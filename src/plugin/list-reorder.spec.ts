// @vitest-environment jsdom
import { EditorSelection, EditorState, Text } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { applyChanges, type Doc } from 'md-dragger/domain';
import { describe, expect, it } from 'vitest';
import { canReorder, listGroupAt, planListReorder, sortKey, type ListReorderAction } from './list-reorder';
import { reorderList } from './list-reorder-command';

const doc = (text: string) => Text.of(text.split('\n')) as unknown as Doc;

function run(text: string, line: number, action: ListReorderAction): string | null {
    const d = doc(text);
    const group = listGroupAt(d, line, 4);
    if (!group) throw new Error('no list item on this line');
    const plan = planListReorder(d, group, action, 4);
    return plan && applyChanges(d, [plan.change]);
}

const starts = (text: string, line: number) => listGroupAt(doc(text), line, 4)?.items.map((item) => item.startLine);

describe('list groups', () => {
    it('collects consecutive siblings with their nested content', () => {
        const text = '- a\n\t- a1\n\t\t- a11\n- b\n\tnote\n- c';
        expect(listGroupAt(doc(text), 4, 4)).toEqual({
            items: [
                { startLine: 1, endLine: 3 },
                { startLine: 4, endLine: 5 },
                { startLine: 6, endLine: 6 },
            ],
            index: 1,
        });
        expect(starts(text, 2)).toEqual([2]);
    });

    it('ends at blank lines, paragraphs, headings, the parent and another kind of list', () => {
        expect(starts('- a\n- b\n\n- c', 2)).toEqual([1, 2]);
        expect(starts('- a\n\n- b\n- c', 3)).toEqual([3, 4]);
        expect(starts('- a\ntext\n- b\n- c', 3)).toEqual([3, 4]);
        expect(starts('# h\n- a\n- b\n# h', 2)).toEqual([2, 3]);
        expect(starts('- p\n\t- a\n\t- b\n- q\n\t- c', 2)).toEqual([2, 3]);
        expect(starts('- a\n1. b\n2. c', 2)).toEqual([2, 3]);
    });

    it('keeps a blank line inside a sibling from splitting the group', () => {
        expect(starts('- a\n\n\tmore\n- b', 4)).toEqual([1, 4]);
    });

    it('ignores list-like text that is not a list item', () => {
        expect(listGroupAt(doc('```\n- a\n- b\n```'), 2, 4)).toBeNull();
        expect(listGroupAt(doc('---\ntags:\n- a\n- b\n---'), 3, 4)).toBeNull();
        expect(listGroupAt(doc('text'), 1, 4)).toBeNull();
    });

    it('offers only moves that lead somewhere', () => {
        const at = (line: number) => listGroupAt(doc('- a\n- b\n- c'), line, 4)!;
        expect(canReorder(at(1), 'move-up')).toBe(false);
        expect(canReorder(at(1), 'move-bottom')).toBe(true);
        expect(canReorder(at(3), 'move-down')).toBe(false);
        expect(canReorder(at(3), 'move-top')).toBe(true);
        expect(canReorder(listGroupAt(doc('- a'), 1, 4)!, 'sort-asc')).toBe(false);
    });
});

describe('list reordering', () => {
    const list = '- a\n\t- a1\n- b\n- c\n\t- c1';

    it.each<[ListReorderAction, number, string]>([
        ['move-up', 3, '- b\n- a\n\t- a1\n- c\n\t- c1'],
        ['move-down', 1, '- b\n- a\n\t- a1\n- c\n\t- c1'],
        ['move-top', 4, '- c\n\t- c1\n- a\n\t- a1\n- b'],
        ['move-bottom', 1, '- b\n- c\n\t- c1\n- a\n\t- a1'],
        ['reverse', 1, '- c\n\t- c1\n- b\n- a\n\t- a1'],
        ['sort-desc', 1, '- c\n\t- c1\n- b\n- a\n\t- a1'],
    ])('%s takes nested items along', (action, line, expected) => {
        expect(run(list, line, action)).toBe(expected);
    });

    it('plans nothing when the order stays the same', () => {
        expect(run(list, 1, 'sort-asc')).toBeNull();
        expect(run(list, 1, 'move-up')).toBeNull();
        expect(run(list, 4, 'move-down')).toBeNull();
    });

    it('sorts only the level of the item', () => {
        expect(run('- z\n\t- 2\n\t- 1\n- a', 2, 'sort-asc')).toBe('- z\n\t- 1\n\t- 2\n- a');
    });

    it('sorts Japanese in gojuon order and embedded numbers by value', () => {
        expect(run('- みかん\n- いちご\n- ばなな\n- アボカド\n- かき', 1, 'sort-asc')).toBe(
            '- アボカド\n- いちご\n- かき\n- ばなな\n- みかん',
        );
        expect(run('- 第10章\n- 第2章\n- 第1章', 1, 'sort-asc')).toBe('- 第1章\n- 第2章\n- 第10章');
    });

    it('keeps links, URLs, checkboxes, block IDs and indentation verbatim', () => {
        const items = [
            '- [x] [[ノート#見出し|う]] ^id-1',
            '    - [ ] 子 `code`',
            '- [ ] [い](https://example.com/a?b=1&c=(d)#e)',
            '- [/] **あ** https://example.com/x_y_z',
        ];
        expect(run(items.join('\n'), 1, 'sort-asc')).toBe([items[3], items[2], items[0], items[1]].join('\n'));
    });

    it('keeps numbers in place in a numbered list', () => {
        expect(run('8. a\n9. b\n\t1. b1\n10) c', 4, 'move-top')).toBe('8) c\n9. a\n10. b\n\t1. b1');
        expect(run('1. b\n1. a', 1, 'sort-asc')).toBe('1. a\n1. b');
    });

    it('works inside quotes and callouts', () => {
        expect(run('> [!note] t\n> - b\n> \t- b1\n> - a', 2, 'sort-asc')).toBe('> [!note] t\n> - a\n> - b\n> \t- b1');
        expect(run('> - b\n> - a\n> text', 1, 'sort-asc')).toBe('> - a\n> - b\n> text');
    });

    it('compares by the visible text', () => {
        expect(sortKey('- [ ] [[a/b|別名]]', 4)).toBe('別名');
        expect(sortKey('1. [題](https://x.y)', 4)).toBe('題');
        expect(sortKey('* **太字** ==強調==', 4)).toBe('太字 強調');
    });

    it('handles thousands of items quickly', () => {
        const text = Array.from({ length: 5000 }, (_, i) => `- item ${5000 - i}\n\t- child`).join('\n');
        const start = performance.now();
        const result = run(text, 5001, 'sort-asc');
        expect(result?.startsWith('- item 1\n\t- child\n- item 2\n')).toBe(true);
        expect(performance.now() - start).toBeLessThan(2000);
    });
});

describe('reorderList', () => {
    const editor = (text: string, anchor: number) =>
        new EditorView({
            state: EditorState.create({ doc: text, selection: EditorSelection.cursor(anchor) }),
        });

    it('changes the document in one transaction and keeps the cursor in its item', () => {
        const text = 'intro\n- b\n\t- child\n- a\nend';
        const view = editor(text, text.indexOf('ild'));
        expect(reorderList(view, 2, 'sort-asc')).toBe('reordered');
        const result = view.state.doc.toString();
        expect(result).toBe('intro\n- a\n- b\n\t- child\nend');
        expect(view.state.selection.main.head).toBe(result.indexOf('ild'));
        view.destroy();
    });

    it('shifts the cursor with a number that changes width', () => {
        const text = '9. a\n10. b';
        const view = editor(text, text.indexOf('b'));
        reorderList(view, 2, 'move-up');
        expect(view.state.doc.toString()).toBe('9. b\n10. a');
        expect(view.state.selection.main.head).toBe(3);
        view.destroy();
    });

    it('reports lines that are not list items and orders that would not change', () => {
        const view = editor('text\n\n- a\n- b', 0);
        expect(reorderList(view, 1, 'reverse')).toBe('failed');
        expect(reorderList(view, 99, 'reverse')).toBe('failed');
        expect(reorderList(view, 3, 'sort-asc')).toBe('unchanged');
        view.destroy();
    });
});
