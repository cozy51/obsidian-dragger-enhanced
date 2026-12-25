import { type Block, BlockType, type LineMarker } from 'md-dragger/domain';

/** The block kinds whose handles can be shown or hidden separately. */
export const HANDLE_BLOCK_KINDS = [
    'paragraph',
    'heading',
    'bullet',
    'ordered',
    'task',
    'quote',
    'code',
    'table',
    'callout',
    'other',
] as const;
export type HandleBlockKind = (typeof HANDLE_BLOCK_KINDS)[number];

export const LIST_BLOCK_KINDS: readonly HandleBlockKind[] = ['bullet', 'ordered', 'task'];

const KIND_BY_TYPE: Record<BlockType, HandleBlockKind> = {
    [BlockType.Paragraph]: 'paragraph',
    [BlockType.Heading]: 'heading',
    [BlockType.ListItem]: 'bullet',
    [BlockType.Blockquote]: 'quote',
    [BlockType.CodeBlock]: 'code',
    [BlockType.Table]: 'table',
    [BlockType.Callout]: 'callout',
    [BlockType.MathBlock]: 'other',
    [BlockType.Comment]: 'other',
    [BlockType.HorizontalRule]: 'other',
    [BlockType.Unknown]: 'other',
};

export function handleBlockKind(block: Block & { marker?: LineMarker | null }): HandleBlockKind {
    const { marker } = block;
    if (block.type === BlockType.ListItem && marker?.kind === 'list') {
        if (marker.checked !== undefined) return 'task';
        if (marker.markerType === 'ordered') return 'ordered';
    }
    return KIND_BY_TYPE[block.type];
}
