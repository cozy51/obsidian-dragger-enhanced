import { getIcon } from 'obsidian';
import { GRIP_DOTS_CORE_SIZE_RATIO, HANDLE_CORE_SIZE_RATIO } from '../shared/constants';
import { DRAG_SOURCE_HIGHLIGHT_ATTR, DRAG_SOURCE_STYLE_ATTR, HANDLE_ICON_ATTR } from '../shared/dom-selectors';
import { HANDLE_BLOCK_KINDS, LIST_BLOCK_KINDS } from '../shared/block-kinds';
import { HANDLE_KIND_SETTINGS, type DragNDropSettings } from './settings-types';

/** The body classes, attributes, and CSS variables through which styles.css renders the settings. */
export type SettingsPresentation = {
    classes: Record<string, boolean>;
    attributes: Record<string, string>;
    /** An empty value leaves the variable unset, so the stylesheet's fallback applies. */
    cssProps: Record<string, string>;
};

export function settingsPresentation(
    settings: DragNDropSettings,
    state: { isMobile: boolean; mobileDragModeEnabled: boolean },
): SettingsPresentation {
    const visibility = settings.handleVisibility;
    // A right-side gutter mirrors the offset: the handle sits at the right
    // edge, so the configured shift flips sign to keep the same visual margin
    // as on the left.
    const offset =
        settings.handleGutterPosition === 'right'
            ? -settings.handleHorizontalOffsetPx
            : settings.handleHorizontalOffsetPx;
    const handleColor = settings.handleColorMode === 'theme' ? 'var(--interactive-accent)' : settings.handleColor;
    const size = settings.handleSize;
    let customIcon = '';
    if (settings.handleIcon === 'custom') {
        const icon = getIcon(settings.customHandleIcon);
        if (!icon) throw new Error(`Dragger: custom handle icon "${settings.customHandleIcon}" is not registered`);
        icon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        customIcon = `url("data:image/svg+xml,${encodeURIComponent(icon.outerHTML)}")`;
    }
    return {
        classes: {
            'dge-handles-always': visibility === 'always',
            'dge-handles-hidden': visibility === 'hidden',
            'dge-simple-handles': !settings.enableHandleCapsule,
            'dge-hide-type-icon': !settings.showBlockTypeIcon,
            ...Object.fromEntries(
                HANDLE_BLOCK_KINDS.map((kind) => [
                    `dge-hide-${kind}`,
                    settings.listOnlyMode ? !LIST_BLOCK_KINDS.includes(kind) : !settings[HANDLE_KIND_SETTINGS[kind]],
                ]),
            ),
            'dge-mobile-handles-hidden': state.isMobile && !settings.enableMobileTextLongPressDrag,
            'dge-mobile-drag-mode-enabled': state.mobileDragModeEnabled,
        },
        attributes: {
            [DRAG_SOURCE_STYLE_ATTR]: settings.selectionVisualStyle,
            [DRAG_SOURCE_HIGHLIGHT_ATTR]: settings.enableBlockSelectionHighlight ? 'on' : 'off',
            [HANDLE_ICON_ATTR]: settings.handleIcon,
        },
        cssProps: {
            '--dge-handle-horizontal-offset-px': `${offset}px`,
            '--dge-handle-color': handleColor,
            '--dge-handle-color-hover': handleColor,
            // Theme mode: leave the variable unset so the drop indicator falls
            // back to the same accent-derived color as the source highlight
            // edge (--dge-drag-source-border) in the stylesheet.
            '--dge-drop-indicator-color': settings.indicatorColorMode === 'custom' ? settings.indicatorColor : '',
            '--dge-handle-size': `${size}px`,
            '--dge-handle-opacity': `${settings.handleOpacity / 100}`,
            '--dge-handle-hover-opacity': `${settings.handleHoverOpacity / 100}`,
            '--dge-handle-core-size': `${Math.round(size * HANDLE_CORE_SIZE_RATIO)}px`,
            '--dge-grip-dots-core-size': `${Math.round(size * GRIP_DOTS_CORE_SIZE_RATIO)}px`,
            '--dge-custom-handle-icon': customIcon,
        },
    };
}

/**
 * Keeps the settings presented on the body of every document that hosts a Dragger editor: the main window, each
 * pop-out window, and each canvas card's iframe. Obsidian mirrors only part of the main body into card iframes, so
 * each document is presented directly.
 */
export class SettingsPresenter {
    private readonly documents = new Set<Document>();
    private presentation: SettingsPresentation | null = null;

    /** Presents the settings in a document hosting a Dragger editor. Cheap to repeat. */
    presentIn(doc: Document): void {
        if (this.documents.has(doc)) return;
        // Every card edit brings a fresh iframe document; drop the closed ones
        // as new ones arrive, so they can be freed.
        this.forgetClosedDocuments();
        this.documents.add(doc);
        if (this.presentation !== null) show(doc.body, this.presentation);
    }

    update(presentation: SettingsPresentation): void {
        this.presentation = presentation;
        this.forgetClosedDocuments();
        for (const doc of this.documents) show(doc.body, presentation);
    }

    /** Removes the presentation from every document, and presents nothing until the next update. */
    clear(): void {
        const presentation = this.presentation;
        if (presentation !== null) {
            for (const doc of this.documents) {
                const body = doc.body;
                for (const name of Object.keys(presentation.classes)) body.classList.remove(name);
                for (const name of Object.keys(presentation.attributes)) body.removeAttribute(name);
                for (const name of Object.keys(presentation.cssProps)) body.style.removeProperty(name);
            }
        }
        this.documents.clear();
        this.presentation = null;
    }

    // A closed pop-out window, or a card that stopped editing.
    private forgetClosedDocuments(): void {
        for (const doc of this.documents) {
            if (doc.defaultView === null) this.documents.delete(doc);
        }
    }
}

// Standard DOM only: a card iframe's elements come from another realm, which
// need not carry Obsidian's element helpers (setCssProps and friends).
function show(body: HTMLElement, presentation: SettingsPresentation): void {
    for (const [name, on] of Object.entries(presentation.classes)) body.classList.toggle(name, on);
    for (const [name, value] of Object.entries(presentation.attributes)) body.setAttribute(name, value);
    for (const [name, value] of Object.entries(presentation.cssProps)) {
        if (value === '') body.style.removeProperty(name);
        else body.style.setProperty(name, value);
    }
}
