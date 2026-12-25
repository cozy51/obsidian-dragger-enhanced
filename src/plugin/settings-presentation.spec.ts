// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, type DragNDropSettings } from './settings-types';
import { SettingsPresenter, settingsPresentation } from './settings-presentation';

const desktop = { isMobile: false, mobileDragModeEnabled: false };
const present = (settings: Partial<DragNDropSettings>) =>
    settingsPresentation({ ...DEFAULT_SETTINGS, ...settings }, desktop);

let frames: HTMLIFrameElement[] = [];
afterEach(() => {
    for (const frame of frames) frame.remove();
    frames = [];
});

/** A document hosting an editor elsewhere, like a canvas card's iframe. */
function frameDocument(): Document {
    const frame = document.createElement('iframe');
    document.body.appendChild(frame);
    frames.push(frame);
    return frame.contentDocument as Document;
}

/**
 * A document whose window can close, as a canvas card's iframe document does when editing stops. A stand-in, because
 * jsdom keeps a removed iframe's window.
 */
function closableDocument() {
    const doc = { defaultView: window as Window | null, body: document.createElement('body') };
    return {
        doc: doc as unknown as Document,
        close: () => {
            doc.defaultView = null;
        },
    };
}

function bodyState(doc: Document) {
    return {
        classes: [...doc.body.classList].filter((name) => name.startsWith('dge-')),
        icon: doc.body.getAttribute('data-dge-handle-icon'),
        size: doc.body.style.getPropertyValue('--dge-handle-size'),
    };
}

describe('SettingsPresenter', () => {
    it('presents the settings in every document it is given', () => {
        const presenter = new SettingsPresenter();
        presenter.update(present({ handleVisibility: 'always', handleIcon: 'square' }));
        const frame = frameDocument();

        presenter.presentIn(document);
        presenter.presentIn(frame);

        for (const doc of [document, frame]) {
            expect(bodyState(doc)).toEqual({ classes: ['dge-handles-always'], icon: 'square', size: '20px' });
        }
        presenter.clear();
    });

    it('updates every presented document when the settings change', () => {
        const presenter = new SettingsPresenter();
        presenter.update(present({ handleVisibility: 'always' }));
        const frame = frameDocument();
        presenter.presentIn(document);
        presenter.presentIn(frame);

        presenter.update(present({ handleVisibility: 'hidden', handleIcon: 'grip-lines', handleSize: 30 }));

        for (const doc of [document, frame]) {
            expect(bodyState(doc)).toEqual({ classes: ['dge-handles-hidden'], icon: 'grip-lines', size: '30px' });
        }
        presenter.clear();
    });

    it('presents nothing in a document handed to it after it was cleared', () => {
        const presenter = new SettingsPresenter();
        presenter.update(present({ handleVisibility: 'always' }));
        presenter.clear();

        presenter.presentIn(frameDocument());

        expect(bodyState(frames[0].contentDocument as Document)).toEqual({ classes: [], icon: null, size: '' });
    });

    it('stops updating a document once its window has closed', () => {
        const presenter = new SettingsPresenter();
        presenter.update(present({ handleIcon: 'square' }));
        const card = closableDocument();
        presenter.presentIn(card.doc);
        card.close();

        presenter.update(present({ handleIcon: 'grip-lines' }));

        expect(bodyState(card.doc).icon).toBe('square');
        presenter.clear();
    });

    it('lets go of a closed document once another document is presented', () => {
        // Every card edit gets a fresh iframe document, discarded when editing stops.
        const presenter = new SettingsPresenter();
        presenter.update(present({ handleVisibility: 'always' }));
        const card = closableDocument();
        presenter.presentIn(card.doc);
        card.close();

        presenter.presentIn(frameDocument());
        presenter.clear();

        // clear() strips every document the presenter still holds.
        expect(bodyState(card.doc).classes).toEqual(['dge-handles-always']);
    });

    it('removes every class, attribute, and CSS variable it set when cleared', () => {
        const presenter = new SettingsPresenter();
        presenter.update(
            present({ handleVisibility: 'always', indicatorColorMode: 'custom', indicatorColor: '#ff0000' }),
        );
        const frame = frameDocument();
        presenter.presentIn(document);
        presenter.presentIn(frame);

        presenter.clear();

        for (const doc of [document, frame]) {
            expect([...doc.body.classList].filter((name) => name.startsWith('dge-'))).toEqual([]);
            expect([...doc.body.attributes].map((a) => a.name).filter((name) => name.startsWith('data-d-'))).toEqual(
                [],
            );
            expect([...doc.body.style].filter((name) => name.startsWith('--d-'))).toEqual([]);
        }
    });
});

describe('settingsPresentation', () => {
    const presented = (settings: Partial<DragNDropSettings>, variable: string) => {
        const presenter = new SettingsPresenter();
        presenter.update(present(settings));
        presenter.presentIn(document);
        const value = document.body.style.getPropertyValue(variable);
        presenter.clear();
        return value;
    };

    it('toggles the simple handle class when the capsule handle is disabled', () => {
        expect(present({}).classes['dge-simple-handles']).toBe(false);
        expect(present({ enableHandleCapsule: false }).classes['dge-simple-handles']).toBe(true);
    });

    it('leaves the drop indicator colour unset in theme mode', () => {
        expect(presented({ indicatorColorMode: 'theme' }, '--dge-drop-indicator-color')).toBe('');
        expect(
            presented({ indicatorColorMode: 'custom', indicatorColor: '#123456' }, '--dge-drop-indicator-color'),
        ).toBe('#123456');
    });

    it('mirrors the handle offset for a right-side gutter', () => {
        expect(presented({ handleHorizontalOffsetPx: -8 }, '--dge-handle-horizontal-offset-px')).toBe('-8px');
        expect(
            presented(
                { handleHorizontalOffsetPx: -8, handleGutterPosition: 'right' },
                '--dge-handle-horizontal-offset-px',
            ),
        ).toBe('8px');
    });
});

describe('Dragger Enhanced settings', () => {
    const hidden = (settings: Partial<DragNDropSettings>) =>
        Object.entries(present(settings).classes)
            .filter(([name, on]) => on && name.startsWith('dge-hide-'))
            .map(([name]) => name.slice('dge-hide-'.length));

    it('hides nothing by default', () => {
        expect(hidden({})).toEqual([]);
        expect(DEFAULT_SETTINGS).toMatchObject({
            displayLanguage: 'ja',
            handleVisibility: 'always',
            autoAdjustHandlePosition: true,
            handleHorizontalOffsetPx: 0,
            handleOpacity: 40,
            handleHoverOpacity: 100,
            handleColorMode: 'theme',
            showBlockTypeIcon: true,
            listOnlyMode: false,
        });
    });

    it('hides the block kinds that are turned off', () => {
        expect(hidden({ showHandleTable: false, showHandleTask: false })).toEqual(['task', 'table']);
    });

    it('shows every list kind and nothing else in list-only mode, whatever the toggles say', () => {
        expect(hidden({ listOnlyMode: true, showHandleBullet: false })).toEqual([
            'paragraph',
            'heading',
            'quote',
            'code',
            'table',
            'callout',
            'other',
        ]);
    });

    it('presents opacities as fractions and hides the type icon alone', () => {
        const { cssProps, classes } = present({ handleOpacity: 25, handleHoverOpacity: 90, showBlockTypeIcon: false });
        expect(cssProps['--dge-handle-opacity']).toBe('0.25');
        expect(cssProps['--dge-handle-hover-opacity']).toBe('0.9');
        expect(classes['dge-hide-type-icon']).toBe(true);
        expect(classes['dge-simple-handles']).toBe(false);
    });
});
