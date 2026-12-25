// @vitest-environment jsdom
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { App } from 'obsidian';
import { DEFAULT_SETTINGS } from '../../plugin/settings-types';
import { dragHandleExtension, type ObsidianDraggerHost } from './obsidian-dragger';

function host(): ObsidianDraggerHost {
    return {
        app: { workspace: { getLeavesOfType: () => [] } } as unknown as App,
        settings: { ...DEFAULT_SETTINGS },
        isMobilePlatform: () => false,
        isMobileDragModeEnabled: () => false,
        notifyDragDrop: () => {},
        notifyPartialDrop: () => {},
        openBlockMenu: vi.fn(),
        settingsPresenter: { presentIn: () => {} },
        handleGeometryRefreshers: new Set(),
    };
}

const open = (plugin: ObsidianDraggerHost, doc = '- a\n- b\n\ntext') =>
    new EditorView({
        state: EditorState.create({ doc, extensions: dragHandleExtension(plugin) }),
        parent: document.body.appendChild(document.createElement('div')),
    });

const frames = async (n = 3) => {
    for (let i = 0; i < n; i++) await new Promise((resolve) => window.requestAnimationFrame(resolve));
};

afterEach(() => document.body.replaceChildren());

describe('handle geometry lifecycle', () => {
    it('registers one refresher per editor and releases it with the editor', () => {
        const plugin = host();
        const views = [open(plugin), open(plugin)];
        expect(plugin.handleGeometryRefreshers.size).toBe(2);
        views[0].destroy();
        expect(plugin.handleGeometryRefreshers.size).toBe(1);
        views[1].destroy();
        expect(plugin.handleGeometryRefreshers.size).toBe(0);
    });

    it('leaves no style or attribute on the editor once it is gone', async () => {
        const view = open(host());
        await frames();
        expect(view.dom.style.getPropertyValue('--dge-handle-text-offset')).not.toBe('');
        view.destroy();
        expect(view.dom.getAttribute('style') ?? '').not.toContain('--dge-');
        expect(view.dom.getAttributeNames().filter((name) => name.startsWith('data-dge-'))).toEqual([]);
    });

    it('does not write again while nothing changes', async () => {
        const plugin = host();
        const view = open(plugin);
        await frames(5);
        const setProperty = vi.spyOn(view.dom.style, 'setProperty');
        for (const refresh of plugin.handleGeometryRefreshers) refresh();
        await frames();
        expect(setProperty).not.toHaveBeenCalled();
        view.destroy();
    });
});

describe('handle DOM', () => {
    it('marks each handle with its block kind', () => {
        const view = open(host(), '# h\n\ntext\n\n- a\n\n1. b\n\n- [ ] c\n\n> q');
        const kinds = [...view.dom.querySelectorAll('.md-dragger-handle')].map((el) =>
            el.getAttribute('data-dge-block-kind'),
        );
        expect(kinds).toEqual(['heading', 'paragraph', 'bullet', 'ordered', 'task', 'quote']);
        view.destroy();
    });

    it('opens the block menu once on right-click and suppresses the editor menu', () => {
        const plugin = host();
        const view = open(plugin);
        const handle = view.dom.querySelector('.md-dragger-handle') as HTMLElement;
        const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
        handle.dispatchEvent(event);
        expect(plugin.openBlockMenu).toHaveBeenCalledTimes(1);
        expect(vi.mocked(plugin.openBlockMenu).mock.calls[0][2]).toBe(1);
        expect(event.defaultPrevented).toBe(true);

        view.contentDOM.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 }));
        expect(plugin.openBlockMenu).toHaveBeenCalledTimes(1);
        view.destroy();
    });
});
