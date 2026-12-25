import { EditorSelection, EditorState } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { editorInfoField } from 'obsidian';
import { restoreFoldsAfterReorder } from '../platform/obsidian/fold-preserving-commit';
import { listGroupAt, planListReorder, type ListReorderAction, type ListReorderPlan } from './list-reorder';

/**
 * Reorders the list item starting at `line` within its group, as one transaction and therefore one undo step.
 * Cursors stay in the item they were in.
 */
export function reorderList(
    view: EditorView,
    line: number,
    action: ListReorderAction,
): 'reordered' | 'unchanged' | 'failed' {
    const { doc } = view.state;
    if (line > doc.lines) return 'failed';
    const tabSize = view.state.facet(EditorState.tabSize);
    const group = listGroupAt(doc, line, tabSize);
    if (!group) return 'failed';
    const plan = planListReorder(doc, group, action, tabSize);
    if (!plan) return 'unchanged';

    const app = view.state.field(editorInfoField, false)?.app;
    restoreFoldsAfterReorder(app ?? null, view, plan.moves, () => {
        view.dispatch({
            changes: plan.change,
            selection: movedSelection(view.state, plan),
            userEvent: 'move.line',
            scrollIntoView: false,
        });
    });
    return 'reordered';
}

function movedSelection(state: EditorState, { change, moves }: ListReorderPlan): EditorSelection {
    const after = state.changes(change).apply(state.doc);
    const map = (pos: number): number => {
        if (pos < change.from) return pos;
        if (pos > change.to) return pos + change.insert.length - (change.to - change.from);
        const line = state.doc.lineAt(pos);
        const move = moves.find(({ from }) => line.number >= from.startLine && line.number <= from.endLine);
        if (!move) return pos;
        const target = after.line(move.toStartLine + line.number - move.from.startLine);
        // A number that got wider or narrower shifts the text behind it.
        const shift = line.number === move.from.startLine ? move.markerDelta : 0;
        return target.from + Math.min(target.length, Math.max(0, pos - line.from + shift));
    };
    return EditorSelection.create(
        state.selection.ranges.map((range) => EditorSelection.range(map(range.anchor), map(range.head))),
        state.selection.mainIndex,
    );
}
