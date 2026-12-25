import { Direction, EditorView, ViewPlugin, type ViewUpdate } from '@codemirror/view';
import type { Extension } from '@codemirror/state';
import { HANDLE_CLASS } from 'md-dragger/adapter/codemirror';
import { CARD_EDITOR_ATTR, HANDLE_INSET_ATTR } from '../../shared/dom-selectors';
import { resolveHandleLayout, type HandleLayoutInput } from './handle-layout';

export type HandleGeometryHost = {
    settings: {
        autoAdjustHandlePosition: boolean;
        handleVisibility: 'always' | 'hover' | 'hidden';
        handleHorizontalOffsetPx: number;
        handleSize: number;
        handleGutterPosition: 'left' | 'right';
    };
    isMobilePlatform(): boolean;
    /** Callbacks that re-measure each live editor after a settings or theme change. */
    handleGeometryRefreshers: Set<() => void>;
};

/** Width of Obsidian's fold arrow including its padding; a wider one in a theme is measured. */
const FOLD_INDICATOR_WIDTH_PX = 15;
/** Gap between the text and a handle on its far side, where there is no fold arrow. */
const AFTER_TEXT_GAP_PX = 6;
/** Capsule chrome and type badge beside the grip: used until a rendered handle has been measured. */
const HANDLE_CHROME_ESTIMATE_PX = 30;

/** A margin that returns to its previous width this soon is flipping between two layouts, not following the user. */
const FLIP_WINDOW_MS = 300;

const VAR_WIDTH = '--dge-handle-width';
const VAR_TEXT_OFFSET = '--dge-handle-text-offset';
const VAR_FOLD_OFFSET = '--dge-collapse-indicator-offset';
const VAR_CARD_GUTTER = '--dge-gutter-left';
const VAR_INSET = '--dge-handle-inset';

type Measured = {
    textOffset: number;
    foldOffset: number;
    inset: number;
    insetSide: 'left' | 'right';
    handleWidth: number;
    cardGutterLeft: number | null;
};

/** The first rendered text line of this editor, not one of an editor nested in a widget. */
export function firstTextLine(view: EditorView): HTMLElement | null {
    return view.contentDOM.querySelector<HTMLElement>(':scope > .cm-line');
}

/**
 * Measures the host geometry that CSS cannot know — text edge, line numbers, fold arrow, clipping edge — and hands
 * the stylesheet the resulting handle position and the margin to reserve for it. All reads run in CodeMirror's
 * measure phase, and values are only written when they changed.
 */
export function handleGeometry(host: HandleGeometryHost, enabled: (view: EditorView) => boolean): Extension {
    return ViewPlugin.fromClass(
        class {
            private inset = 0;
            private previousInset = 0;
            private insetChangedAt = -Infinity;
            private foldWidth = FOLD_INDICATOR_WIDTH_PX;
            private handleWidth: number | null = null;
            private readonly written = new Map<string, string>();
            private measuredDocument: Document;
            private readonly resizeObserver: ResizeObserver | null;
            private observedSize = '';
            private destroyed = false;

            private readonly request = {
                key: this,
                read: (view: EditorView) => this.read(view),
                write: (measured: Measured | null, view: EditorView) => {
                    if (measured && !this.destroyed) this.write(measured, view);
                },
            };
            private readonly measure = () => {
                if (!this.destroyed) this.view.requestMeasure(this.request);
            };
            private readonly refresh = () => {
                this.handleWidth = null;
                this.foldWidth = FOLD_INDICATOR_WIDTH_PX;
                this.measure();
            };
            // Obsidian can move an editor to another document (canvas card, pop-out window) without an event.
            private readonly onPointerOver = () => {
                if (this.view.dom.ownerDocument !== this.measuredDocument) this.measure();
            };

            constructor(private readonly view: EditorView) {
                this.measuredDocument = view.dom.ownerDocument;
                const win = this.measuredDocument.defaultView;
                this.measure();
                win?.requestAnimationFrame(this.measure);
                view.dom.addEventListener('pointerover', this.onPointerOver, true);
                host.handleGeometryRefreshers.add(this.refresh);
                // Pane resizes, and "Readable line length" toggles that keep the pane's size. The height changes
                // with every new line, so only widths count.
                this.resizeObserver = win?.ResizeObserver
                    ? new win.ResizeObserver(() => {
                          const size = `${view.scrollDOM.clientWidth}/${view.contentDOM.offsetWidth}`;
                          if (size === this.observedSize) return;
                          this.observedSize = size;
                          this.measure();
                      })
                    : null;
                this.resizeObserver?.observe(view.scrollDOM);
                this.resizeObserver?.observe(view.contentDOM);
            }

            update(update: ViewUpdate) {
                if (
                    update.geometryChanged ||
                    update.viewportChanged ||
                    update.transactions.some((tr) => tr.reconfigured)
                ) {
                    this.measure();
                }
            }

            destroy() {
                this.destroyed = true;
                this.resizeObserver?.disconnect();
                host.handleGeometryRefreshers.delete(this.refresh);
                const dom = this.view.dom;
                dom.removeEventListener('pointerover', this.onPointerOver, true);
                for (const name of this.written.keys()) dom.style.removeProperty(name);
                dom.removeAttribute(CARD_EDITOR_ATTR);
                dom.removeAttribute(HANDLE_INSET_ATTR);
            }

            private read(view: EditorView): Measured | null {
                this.measuredDocument = view.dom.ownerDocument;
                const line = firstTextLine(view)?.getBoundingClientRect();
                const gutter = view.dom.querySelector<HTMLElement>('.md-dragger-gutter');
                if (!line || !gutter) return null;
                const rail = gutter.getBoundingClientRect();
                const rtl = view.textDirection === Direction.RTL;
                const after = host.settings.handleGutterPosition === 'right';
                const onRight = after !== rtl;

                const arrow = view.contentDOM.querySelector('.cm-fold-indicator .collapse-indicator');
                const arrowWidth = arrow?.getBoundingClientRect().width ?? 0;
                const handleWidth = renderedHandleWidth(gutter);
                if (handleWidth > 0) this.handleWidth = handleWidth;

                const scroller = view.scrollDOM.getBoundingClientRect();
                const inCard = view.dom.ownerDocument.defaultView?.frameElement != null;
                const { settings } = host;
                const auto =
                    settings.autoAdjustHandlePosition &&
                    settings.handleVisibility !== 'hidden' &&
                    !inCard &&
                    // Mobile handles have a real rail of their own.
                    !host.isMobilePlatform() &&
                    enabled(view);

                if (!auto) {
                    return {
                        // Without adjustment, a handle after the text sits on its rail at the editor's edge.
                        textOffset: after
                            ? 0
                            : rtl
                              ? Math.min(0, line.right - rail.right)
                              : Math.max(0, line.left - rail.left),
                        foldOffset: after ? 0 : arrowWidth,
                        inset: 0,
                        insetSide: 'left',
                        handleWidth,
                        cardGutterLeft: inCard ? rail.left - scroller.left : null,
                    };
                }

                // The arrow is only rendered on foldable lines: keep the widest seen, so scrolling them in and out
                // of view does not move the handles.
                this.foldWidth = Math.max(this.foldWidth, arrowWidth);
                const { clientLeft, clientWidth, scrollLeft } = view.scrollDOM;
                const clipLeft = scroller.left + clientLeft - scrollLeft;
                const clipRight = clipLeft + clientWidth;
                const near = (rect: DOMRect) => (onRight ? clipRight - rect.right : rect.left - clipLeft);
                const far = (rect: DOMRect) => (onRight ? clipRight - rect.left : rect.right - clipLeft);

                const layout = resolveHandleLayout({
                    rail: near(rail),
                    text: near(line),
                    gutters: otherGutters(gutter, near, far),
                    foldWidth: after ? AFTER_TEXT_GAP_PX : this.foldWidth,
                    handleWidth: this.handleWidth ?? settings.handleSize + HANDLE_CHROME_ESTIMATE_PX,
                    offset: settings.handleHorizontalOffsetPx,
                    inset: this.inset,
                });
                return {
                    // CSS moves by physical x.
                    textOffset: onRight ? -layout.textOffset : layout.textOffset,
                    foldOffset: layout.foldOffset,
                    inset: layout.inset,
                    insetSide: onRight ? 'right' : 'left',
                    handleWidth,
                    cardGutterLeft: null,
                };
            }

            private write(measured: Measured, view: EditorView) {
                this.setVar(VAR_WIDTH, measured.handleWidth > 0 ? `${measured.handleWidth}px` : '');
                this.setVar(VAR_TEXT_OFFSET, `${measured.textOffset}px`);
                this.setVar(VAR_FOLD_OFFSET, `${measured.foldOffset}px`);
                this.setVar(VAR_CARD_GUTTER, measured.cardGutterLeft === null ? '' : `${measured.cardGutterLeft}px`);
                view.dom.toggleAttribute(CARD_EDITOR_ATTR, measured.cardGutterLeft !== null);

                const now = performance.now();
                // Some theme may lay out so that neither margin is stable: stay on the wider one.
                const flipping =
                    measured.inset < this.inset &&
                    measured.inset === this.previousInset &&
                    now - this.insetChangedAt < FLIP_WINDOW_MS;
                if (measured.inset === this.inset || flipping) return;
                this.setVar(VAR_INSET, measured.inset > 0 ? `${measured.inset}px` : '');
                if (measured.inset === 0) view.dom.removeAttribute(HANDLE_INSET_ATTR);
                else view.dom.setAttribute(HANDLE_INSET_ATTR, measured.insetSide);
                this.previousInset = this.inset;
                this.insetChangedAt = now;
                this.inset = measured.inset;
                // The text moved: measure again until the reserved margin settles.
                this.measure();
            }

            private setVar(name: string, value: string) {
                if ((this.written.get(name) ?? '') === value) return;
                this.written.set(name, value);
                if (value === '') this.view.dom.style.removeProperty(name);
                else this.view.dom.style.setProperty(name, value);
            }
        },
    );
}

/** Handles of block types the user turned off are not displayed and have no width. */
function renderedHandleWidth(gutter: HTMLElement): number {
    for (const handle of Array.from(gutter.querySelectorAll<HTMLElement>(`.${HANDLE_CLASS}`))) {
        const { width } = handle.getBoundingClientRect();
        if (width > 0) return width;
    }
    return 0;
}

function otherGutters(
    own: HTMLElement,
    near: (rect: DOMRect) => number,
    far: (rect: DOMRect) => number,
): HandleLayoutInput['gutters'] {
    const container = own.parentElement;
    if (!container) return null;
    const rects = Array.from(container.querySelectorAll(':scope > .cm-gutter'))
        .filter((gutter) => gutter !== own)
        .map((gutter) => gutter.getBoundingClientRect())
        .filter((rect) => rect.width > 0);
    if (rects.length === 0) return null;
    const position = container.ownerDocument.defaultView?.getComputedStyle(container).position;
    return { near: Math.min(...rects.map(near)), far: Math.max(...rects.map(far)), pinned: position === 'absolute' };
}
