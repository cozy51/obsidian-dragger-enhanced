import { describe, expect, it } from 'vitest';
import { type Block, BlockType, type LineMarker } from 'md-dragger/domain';
import { HANDLE_BLOCK_KINDS, handleBlockKind } from './block-kinds';

const block = (type: BlockType, marker?: Partial<LineMarker>) =>
    ({ type, marker }) as unknown as Block & { marker?: LineMarker };

describe('handleBlockKind', () => {
    it('tells bulleted, numbered and task items apart', () => {
        const item = (marker: object) => handleBlockKind(block(BlockType.ListItem, { kind: 'list', ...marker }));
        expect(item({ markerType: 'unordered' })).toBe('bullet');
        expect(item({ markerType: 'ordered' })).toBe('ordered');
        expect(item({ markerType: 'unordered', checked: false })).toBe('task');
        expect(item({ markerType: 'ordered', checked: true })).toBe('task');
    });

    it('gives every block type a kind that has a setting', () => {
        for (const type of Object.values(BlockType)) {
            expect(HANDLE_BLOCK_KINDS).toContain(handleBlockKind(block(type as BlockType)));
        }
    });
});
