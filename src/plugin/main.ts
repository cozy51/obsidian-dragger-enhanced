import { MarkdownView, Notice, Platform, Plugin, setIcon } from 'obsidian';
import type { Extension } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { dragHandleExtension } from '../platform/codemirror/obsidian-dragger';
import { DragNDropSettingTab } from './settings';
import { SettingsPresenter, settingsPresentation } from './settings-presentation';
import type { DragNDropSettings } from './settings-types';
import { migrateSettings } from './settings-migrations';
import { registerMobileToolbarCommands } from './mobile-toolbar-commands';
import { closeBlockTypeMenu, openBlockTypeMenu } from './block-type-menu';
import { setDisplayLanguage, t } from './i18n';

export default class DragNDropPlugin extends Plugin {
    settings: DragNDropSettings;
    // The editor extension hands it each document that hosts an editor.
    readonly settingsPresenter = new SettingsPresenter();
    // Each live editor's handle geometry registers itself here.
    readonly handleGeometryRefreshers = new Set<() => void>();
    private readonly editorExtensions: Extension[] = [];
    private appliedGutterPosition?: DragNDropSettings['handleGutterPosition'];
    private mobileDragModeActionByView = new WeakMap<MarkdownView, HTMLElement>();
    private readonly mobileDragModeActionEls = new Set<HTMLElement>();
    private mobileDragModeEnabled = false;
    // Suppress native caret/text selection while mobile drag mode is on.
    // Scroll/pan is NOT locked for the whole mode — only during active gesture
    // (see mobile gesture lock class driven by state_changed).
    private readonly onSelectStartWhileDragMode = (event: Event) => {
        if (!this.mobileDragModeEnabled) return;
        event.preventDefault();
    };
    private readonly onSelectionChangeWhileDragMode = () => {
        if (!this.mobileDragModeEnabled) return;
        this.clearNativeSelection();
    };

    async onload() {
        await this.loadSettings();

        this.editorExtensions[0] = dragHandleExtension(this);
        this.registerEditorExtension(this.editorExtensions);
        this.appliedGutterPosition = this.settings.handleGutterPosition;
        registerMobileToolbarCommands(this);
        this.app.workspace.onLayoutReady(() => this.registerMobileDragModeActions());
        this.registerEvent(this.app.workspace.on('layout-change', () => this.registerMobileDragModeActions()));
        this.registerEvent(this.app.workspace.on('active-leaf-change', () => this.registerMobileDragModeActions()));
        // Theme or CSS snippet changed.
        this.registerEvent(this.app.workspace.on('css-change', () => this.refreshHandleGeometry()));
        this.registerEvent(this.app.workspace.on('file-open', () => this.registerMobileDragModeActions()));
        this.addSettingTab(new DragNDropSettingTab(this.app, this));
    }

    onunload() {
        this.setMobileDragModeEnabled(false);
        closeBlockTypeMenu();
        this.settingsPresenter.clear();
        for (const actionEl of this.mobileDragModeActionEls) {
            actionEl.remove();
        }
        this.mobileDragModeActionEls.clear();
    }

    async loadSettings() {
        this.settings = migrateSettings(await this.loadData());
        setDisplayLanguage(this.settings.displayLanguage);
        await this.saveData(this.settings);
        this.applySettings();
    }

    /** Texts already on screen or registered with Obsidian are renewed in the new language. */
    async changeDisplayLanguage(language: DragNDropSettings['displayLanguage']): Promise<void> {
        this.settings.displayLanguage = language;
        setDisplayLanguage(language);
        registerMobileToolbarCommands(this);
        this.syncMobileDragModeActionIcons();
        await this.saveSettings();
    }

    async saveSettings() {
        this.applySettings();
        await this.saveData(this.settings);
    }

    applySettings() {
        if (!this.settings.enableMobileTextLongPressDrag && this.mobileDragModeEnabled) {
            this.setMobileDragModeEnabled(false);
            return;
        }
        this.settingsPresenter.update(
            settingsPresentation(this.settings, {
                isMobile: Platform.isMobile,
                mobileDragModeEnabled: this.mobileDragModeEnabled,
            }),
        );
        if (
            this.appliedGutterPosition !== undefined &&
            this.appliedGutterPosition !== this.settings.handleGutterPosition
        ) {
            this.editorExtensions[0] = dragHandleExtension(this);
            this.app.workspace.updateOptions();
            this.appliedGutterPosition = this.settings.handleGutterPosition;
        }
        this.refreshHandleGeometry();
        this.syncMobileDragModeActionVisibility();
    }

    private refreshHandleGeometry(): void {
        for (const refresh of this.handleGeometryRefreshers) refresh();
    }

    // Called when a drop commits. Drives mobile-mode auto-disable.
    notifyDragDrop(): void {
        if (!Platform.isMobile) return;
        if (this.settings.disableMobileDragModeAfterDrop === false) return;
        this.setMobileDragModeEnabled(false);
    }

    notifyPartialDrop(): void {
        new Notice(t().partialNoteDrop);
    }

    openBlockMenu(view: EditorView, event: MouseEvent | PointerEvent, lineNumber: number): void {
        openBlockTypeMenu(view, event, this.settings, lineNumber);
    }

    isMobileDragModeEnabled(): boolean {
        return this.mobileDragModeEnabled;
    }

    isMobilePlatform(): boolean {
        return Platform.isMobile;
    }

    toggleMobileDragMode(): boolean {
        if (!this.settings.enableMobileTextLongPressDrag) {
            this.setMobileDragModeEnabled(false);
            return false;
        }
        this.setMobileDragModeEnabled(!this.mobileDragModeEnabled);
        return this.mobileDragModeEnabled;
    }

    private setMobileDragModeEnabled(enabled: boolean): void {
        if (this.mobileDragModeEnabled === enabled) return;
        this.mobileDragModeEnabled = enabled;
        if (enabled) {
            this.dismissActiveMobileInput();
            this.installMobileSelectionLock();
        } else {
            this.removeMobileSelectionLock();
        }
        this.applySettings();
        this.syncMobileDragModeActionIcons();
    }

    private installMobileSelectionLock(): void {
        if (!Platform.isMobile) return;
        // Capture phase so we win over editor selection handlers.
        activeDocument.addEventListener('selectstart', this.onSelectStartWhileDragMode, true);
        activeDocument.addEventListener('selectionchange', this.onSelectionChangeWhileDragMode, true);
        this.clearNativeSelection();
    }

    private removeMobileSelectionLock(): void {
        activeDocument.removeEventListener('selectstart', this.onSelectStartWhileDragMode, true);
        activeDocument.removeEventListener('selectionchange', this.onSelectionChangeWhileDragMode, true);
    }

    private clearNativeSelection(): void {
        try {
            const selection = activeWindow.getSelection?.() ?? window.getSelection?.();
            if (selection && selection.rangeCount > 0) selection.removeAllRanges();
        } catch {
            // ignore selection clear failures on limited mobile webviews
        }
    }

    private dismissActiveMobileInput(): void {
        if (!Platform.isMobile) return;
        const win = activeWindow as typeof window;
        const active = activeDocument.activeElement;
        if (!(active instanceof win.HTMLElement)) return;
        const shouldBlur =
            active.instanceOf(win.HTMLInputElement) ||
            active.instanceOf(win.HTMLTextAreaElement) ||
            active.isContentEditable ||
            !!active.closest('.cm-content');
        if (!shouldBlur) return;
        active.blur();
        this.clearNativeSelection();
    }

    private registerMobileDragModeActions(): void {
        if (!Platform.isMobile) return;
        if (!this.isMobileDragModeToggleEnabled()) {
            this.removeMobileDragModeActions();
            return;
        }

        for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
            const view = leaf.view;
            if (!(view instanceof MarkdownView)) continue;

            const existingActionEl = this.mobileDragModeActionByView.get(view);
            if (existingActionEl?.isConnected) continue;
            if (existingActionEl) {
                this.mobileDragModeActionEls.delete(existingActionEl);
            }

            const actionEl = view.addAction(
                this.getMobileDragModeActionIcon(),
                this.getMobileDragModeActionTitle(),
                (event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    this.toggleMobileDragMode();
                },
            );
            this.mobileDragModeActionByView.set(view, actionEl);
            this.mobileDragModeActionEls.add(actionEl);
            this.syncMobileDragModeActionEl(actionEl);
        }
    }

    private syncMobileDragModeActionVisibility(): void {
        if (!Platform.isMobile) return;
        if (!this.isMobileDragModeToggleEnabled()) {
            this.removeMobileDragModeActions();
            return;
        }
        this.registerMobileDragModeActions();
    }

    private removeMobileDragModeActions(): void {
        for (const actionEl of Array.from(this.mobileDragModeActionEls)) {
            actionEl.remove();
        }
        this.mobileDragModeActionEls.clear();
        this.mobileDragModeActionByView = new WeakMap<MarkdownView, HTMLElement>();
    }

    private syncMobileDragModeActionIcons(): void {
        for (const actionEl of Array.from(this.mobileDragModeActionEls)) {
            if (!actionEl.isConnected) {
                this.mobileDragModeActionEls.delete(actionEl);
                continue;
            }
            this.syncMobileDragModeActionEl(actionEl);
        }
    }

    private syncMobileDragModeActionEl(actionEl: HTMLElement): void {
        const title = this.getMobileDragModeActionTitle();
        setIcon(actionEl, this.getMobileDragModeActionIcon());
        actionEl.setAttribute('aria-label', title);
        actionEl.setAttribute('aria-pressed', String(this.mobileDragModeEnabled));
        actionEl.setAttribute('title', title);
    }

    private getMobileDragModeActionIcon(): string {
        return this.mobileDragModeEnabled ? 'check' : 'hand';
    }

    private getMobileDragModeActionTitle(): string {
        return this.mobileDragModeEnabled ? t().mobileDragModeOn : t().mobileDragModeOff;
    }

    private isMobileDragModeToggleEnabled(): boolean {
        return this.settings.enableMobileTextLongPressDrag && this.settings.mobileDragModeToggleEnabled;
    }
}
