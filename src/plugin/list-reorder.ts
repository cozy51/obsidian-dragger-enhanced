import {
    BlockType,
    detectBlock,
    isListLine,
    listMarkerText,
    listMarkerType,
    parseLine,
    type Doc,
    type LineRange,
    type TextChange,
} from 'md-dragger/domain';

export const LIST_REORDER_ACTIONS = [
    'move-up',
    'move-down',
    'move-top',
    'move-bottom',
    'sort-asc',
    'sort-desc',
    'reverse',
] as const;
export type ListReorderAction = (typeof LIST_REORDER_ACTIONS)[number];

/** Consecutive items of one list level, each with everything nested under it. */
export type ListGroup = { items: LineRange[]; index: number };

export type ListReorderPlan = {
    change: TextChange;
    /** Where each line of the group goes, for restoring cursors and folds. */
    moves: { from: LineRange; toStartLine: number; markerDelta: number }[];
};

/**
 * The group of the list item starting at `line`, or null when no list item starts there. A group ends at a blank
 * line between items, at the parent item, and where a numbered list meets a bulleted one.
 */
export function listGroupAt(doc: Doc, line: number, tabSize: number): ListGroup | null {
    const own = parseLine(doc.line(line).text, tabSize);
    const start = itemRange(doc, line, tabSize);
    if (!start || !isListLine(own)) return null;
    const ordered = listMarkerType(own) === 'ordered';
    const isSibling = (text: string): boolean => {
        const parsed = parseLine(text, tabSize);
        return (
            isListLine(parsed) &&
            parsed.quote.depth === own.quote.depth &&
            parsed.indent.width === own.indent.width &&
            (listMarkerType(parsed) === 'ordered') === ordered
        );
    };

    const items = [start];
    for (let next = start.endLine + 1; next <= doc.lines && isSibling(doc.line(next).text); ) {
        const range = itemRange(doc, next, tabSize);
        if (!range) break;
        items.push(range);
        next = range.endLine + 1;
    }

    let index = 0;
    for (let first = line; ; ) {
        const previous = previousSibling(doc, first, own.indent.width, isSibling, tabSize);
        if (!previous) break;
        items.unshift(previous);
        index++;
        first = previous.startLine;
    }
    return { items, index };
}

function itemRange(doc: Doc, line: number, tabSize: number): LineRange | null {
    const block = detectBlock(doc, line, { tabSize });
    return block?.type === BlockType.ListItem && block.lines.startLine === line ? block.lines : null;
}

/** The sibling whose subtree ends right above `first`. */
function previousSibling(
    doc: Doc,
    first: number,
    indent: number,
    isSibling: (text: string) => boolean,
    tabSize: number,
): LineRange | null {
    for (let line = first - 1; line >= 1; line--) {
        const { text } = doc.line(line);
        if (text.trim() === '') {
            if (line === first - 1) return null;
            continue;
        }
        if (isSibling(text)) {
            const range = itemRange(doc, line, tabSize);
            return range?.endLine === first - 1 ? range : null;
        }
        const parsed = parseLine(text, tabSize);
        // Nothing left of the item, other than a sibling, can belong to a sibling's subtree.
        if (parsed.quote.depth === 0 && parsed.indent.width <= indent) return null;
        if (parsed.quote.depth > 0 && isListLine(parsed) && parsed.indent.width < indent) return null;
    }
    return null;
}

/** Whether the action would change anything for the item, judged by position only. */
export function canReorder(group: ListGroup, action: ListReorderAction): boolean {
    if (group.items.length < 2) return false;
    if (action === 'move-up' || action === 'move-top') return group.index > 0;
    if (action === 'move-down' || action === 'move-bottom') return group.index < group.items.length - 1;
    return true;
}

/**
 * Plans one replacement of the whole group. Lines are moved verbatim — nesting, links, checkbox states and block IDs
 * included — except that numbers of a numbered list stay in place, so `1. 2. 3.` still reads `1. 2. 3.`. Returns null
 * when the order would not change.
 */
export function planListReorder(
    doc: Doc,
    group: ListGroup,
    action: ListReorderAction,
    tabSize: number,
): ListReorderPlan | null {
    const { items } = group;
    const order = newOrder(doc, group, action, tabSize);
    if (order.every((from, to) => from === to)) return null;

    const lines: string[] = [];
    const moves: ListReorderPlan['moves'] = [];
    const firstLine = items[0].startLine;
    order.forEach((from, to) => {
        const range = items[from];
        const head = doc.line(range.startLine).text;
        const renumbered = withNumberOf(head, doc.line(items[to].startLine).text, tabSize);
        moves.push({
            from: range,
            toStartLine: firstLine + lines.length,
            markerDelta: renumbered.length - head.length,
        });
        lines.push(renumbered);
        for (let line = range.startLine + 1; line <= range.endLine; line++) lines.push(doc.line(line).text);
    });
    return {
        change: {
            from: doc.line(firstLine).from,
            to: doc.line(items[items.length - 1].endLine).to,
            insert: lines.join('\n'),
        },
        moves,
    };
}

/** Old item indices in their new order. */
function newOrder(doc: Doc, { items, index }: ListGroup, action: ListReorderAction, tabSize: number): number[] {
    const order = items.map((_, i) => i);
    const moveTo = (target: number) => {
        if (target < 0 || target >= order.length) return order;
        order.splice(index, 1);
        order.splice(target, 0, index);
        return order;
    };
    switch (action) {
        case 'move-up':
            return moveTo(index - 1);
        case 'move-down':
            return moveTo(index + 1);
        case 'move-top':
            return moveTo(0);
        case 'move-bottom':
            return moveTo(order.length - 1);
        case 'reverse':
            return order.reverse();
        case 'sort-asc':
        case 'sort-desc': {
            // Kana in gojuon order, Latin letters before kana, embedded numbers by value. Kanji follow the
            // collation's fixed order: their reading is not known.
            const collator = new Intl.Collator('ja', { numeric: true });
            const keys = items.map((item) => sortKey(doc.line(item.startLine).text, tabSize));
            const sign = action === 'sort-asc' ? 1 : -1;
            // Array.sort is stable: equal items keep their order in both directions.
            return order.sort((a, b) => sign * collator.compare(keys[a], keys[b]));
        }
    }
}

/** The text a reader sees at the start of the item: no marker, checkbox, link target or emphasis. */
export function sortKey(text: string, tabSize: number): string {
    return parseLine(text, tabSize)
        .body.replace(/^\[.\]\s+/u, '')
        .replace(/!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, target: string, alias?: string) => alias || target)
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\*\*|__|~~|==|[*`]/g, '')
        .trim();
}

function withNumberOf(text: string, positionText: string, tabSize: number): string {
    const parsed = parseLine(text, tabSize);
    if (listMarkerType(parsed) !== 'ordered') return text;
    const number = /^\d+/.exec(listMarkerText(parseLine(positionText, tabSize)))?.[0];
    if (number === undefined) return text;
    const marker = listMarkerText(parsed);
    const start = text.length - parsed.body.length - marker.length;
    return text.slice(0, start) + marker.replace(/^\d+/, number) + parsed.body;
}
