import { describe, expect, it } from 'vitest';
import { resolveHandleLayout, type HandleLayoutInput } from './handle-layout';

const base: HandleLayoutInput = {
    rail: 32,
    text: 32,
    gutters: null,
    foldWidth: 15,
    handleWidth: 46,
    offset: 0,
    inset: 0,
};

/** Where the handle's outer edge ends up, measured from the clipping edge. */
function handleEdge(input: HandleLayoutInput): number {
    const { textOffset, foldOffset } = resolveHandleLayout(input);
    return input.rail + textOffset - foldOffset - input.handleWidth + input.offset;
}

/** Re-measures after each reservation; `shift` is how much of the inset the text moves by. */
function settle(input: HandleLayoutInput, shift = 1) {
    let inset = input.inset;
    for (let pass = 1; pass <= 30; pass++) {
        const moved = {
            ...input,
            rail: input.rail + inset,
            text: input.text + inset * shift,
            gutters:
                input.gutters && !input.gutters.pinned
                    ? { near: input.gutters.near + inset, far: input.gutters.far + inset, pinned: false }
                    : input.gutters,
            inset,
        };
        const next = resolveHandleLayout(moved).inset;
        if (next === inset) return { inset, edge: handleEdge(moved), pass };
        inset = next;
    }
    throw new Error('the inset never settled');
}

describe('resolveHandleLayout', () => {
    it('reserves nothing when the margin already fits a handle', () => {
        const input = { ...base, rail: 200, text: 200 };
        expect(resolveHandleLayout(input)).toEqual({ textOffset: 0, foldOffset: 15, inset: 0 });
        expect(handleEdge(input)).toBe(139);
    });

    it('reserves exactly the missing margin when readable line length is off', () => {
        expect(handleEdge(base)).toBeLessThan(0);
        expect(settle(base)).toEqual({ inset: 31, edge: 2, pass: 2 });
    });

    it('releases the margin when the pane gets wide enough', () => {
        expect(settle({ ...base, rail: 200, text: 200, inset: 31 }).inset).toBe(0);
    });

    it('settles without oscillating in themes that centre lines, where the text moves by half the inset', () => {
        const { inset, edge } = settle({ ...base, rail: 0, text: 40 }, 0.5);
        expect(inset).toBeGreaterThan(0);
        expect(edge).toBeGreaterThanOrEqual(1.5);
        expect(edge).toBeLessThan(4);
    });

    it('goes beside the line numbers when it would cover them', () => {
        const input = { ...base, text: 80, gutters: { near: 32, far: 56, pinned: false } };
        expect(resolveHandleLayout(input)).toEqual({ textOffset: 0, foldOffset: 0, inset: 16 });
        expect(settle(input).edge).toBe(2);
    });

    it('stays beside the text when line numbers are far away', () => {
        const input = { ...base, rail: 10, text: 300, gutters: { near: 10, far: 34, pinned: false } };
        expect(resolveHandleLayout(input)).toEqual({ textOffset: 290, foldOffset: 15, inset: 0 });
    });

    it.each([1, 0.5])(
        'makes room between pinned line numbers and the text (text moves by %f of the inset)',
        (shift) => {
            const input = { ...base, rail: 0, text: 32, gutters: { near: 0, far: 32, pinned: true } };
            const { edge } = settle(input, shift);
            expect(edge).toBeGreaterThanOrEqual(33.5);
            expect(edge).toBeLessThan(36);
        },
    );

    it.each([-20, 10])('keeps a manually shifted handle (%ipx) inside the editor', (offset) => {
        expect(settle({ ...base, offset })).toMatchObject({ inset: 31 - offset, edge: 2 });
    });
});
