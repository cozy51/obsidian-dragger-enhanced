/**
 * Where the drag handle goes, and how much margin has to be reserved for it.
 *
 * The handle gutter has zero width: a handle is painted over the page margin beside the text. The editor's scroller
 * clips whatever overhangs its edge, so a handle is only visible while that margin is at least as wide as the handle.
 * With "Readable line length" off the margin is just the file margin (32px by default), which is narrower than a
 * handle.
 *
 * Every position is a distance in px from the scroller's edge on the handle's side, growing toward the text, so the
 * same arithmetic serves left and right handles and both text directions.
 */
export type HandleLayoutInput = {
    /** The zero-width handle gutter. */
    rail: number;
    /** The near edge of the text. */
    text: number;
    /**
     * The other gutters (line numbers, …) on the handle's side, or null. `pinned`: they stay at the editor's edge
     * when margin is reserved, as in themes that take them out of the flow, instead of moving with the text.
     */
    gutters: { near: number; far: number; pinned: boolean } | null;
    /** Room kept beside the text for the fold arrow. */
    foldWidth: number;
    handleWidth: number;
    /** The configured fine adjustment; positive moves toward the text. */
    offset: number;
    /** The margin reserved when the positions above were measured. */
    inset: number;
};

export type HandleLayout = {
    /** From the rail to the line the handle's inner edge aligns to. */
    textOffset: number;
    /** Distance kept between that line and the handle. */
    foldOffset: number;
    /** Extra margin the editor has to reserve. */
    inset: number;
};

/** Keeps the handle's border off the clipping edge. */
const EDGE_CLEARANCE_PX = 2;

export function resolveHandleLayout(input: HandleLayoutInput): HandleLayout {
    const { rail, text, gutters, foldWidth, handleWidth, offset, inset } = input;
    // Beside the text, unless that would cover the line numbers: then on their outer side. Pinned ones leave no room
    // there, so the text makes room between them and itself.
    const besideGutters = gutters !== null && !gutters.pinned && text - foldWidth - handleWidth < gutters.far;
    const anchor = besideGutters ? gutters.near : text;
    const foldOffset = besideGutters ? 0 : foldWidth;
    const edge = gutters?.pinned ? gutters.far : 0;
    const required = edge + handleWidth + foldOffset - offset + EDGE_CLEARANCE_PX;
    // Reserving a margin moves the text by that much, or by less in themes that centre each line. Subtracting the
    // current inset from the measured position therefore converges on the exact margin from either side. Half is the
    // least a centred line moves, which bounds the result at twice the required margin.
    return {
        textOffset: anchor - rail,
        foldOffset,
        inset: Math.min(2 * Math.ceil(required), Math.max(0, Math.ceil(required - (anchor - inset)))),
    };
}
