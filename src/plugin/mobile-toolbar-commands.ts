import { type App, type MarkdownView, Platform, type Command } from 'obsidian';
import { getCodeMirrorView } from '../platform/obsidian/views';
import type { BlockMenuSettings } from './block-menu-items';
import { openBlockTypeMenu } from './block-type-menu';
import { t } from './i18n';

/** Registering again replaces the commands, which renews their names after a language change. */
export function registerMobileToolbarCommands(plugin: {
    app: App;
    settings: BlockMenuSettings;
    addCommand: (command: Command) => Command;
    toggleMobileDragMode: () => boolean;
}): void {
    plugin.addCommand({
        id: 'open-current-block-type-menu',
        name: t().commandChangeBlockType,
        icon: 'replace',
        mobileOnly: true,
        checkCallback: (checking) => {
            if (!Platform.isMobile) return false;
            const markdownView = plugin.app.workspace.getMostRecentLeaf()?.view;
            if (markdownView?.getViewType() !== 'markdown') return false;
            const view = getCodeMirrorView(markdownView as MarkdownView);
            if (!view) return false;
            if (!checking) {
                openBlockTypeMenu(view, null, plugin.settings);
            }
            return true;
        },
    });

    plugin.addCommand({
        id: 'toggle-mobile-drag-mode',
        name: t().commandToggleMobileDragMode,
        icon: 'hand',
        mobileOnly: true,
        checkCallback: (checking) => {
            if (!Platform.isMobile) return false;
            if (!checking) {
                plugin.toggleMobileDragMode();
            }
            return true;
        },
    });
}
