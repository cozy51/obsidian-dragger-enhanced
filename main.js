var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/plugin/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => DragNDropPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian9 = require("obsidian");

// src/platform/codemirror/obsidian-dragger.ts
var import_obsidian2 = require("obsidian");
var import_state6 = require("@codemirror/state");
var import_view7 = require("@codemirror/view");

// node_modules/.pnpm/md-dragger@3.2.0_@codemirror+state@6.7.6_@codemirror+view@6.43.15/node_modules/md-dragger/dist/npm/adapter/codemirror.mjs
var import_view = require("@codemirror/view");
var import_state = require("@codemirror/state");
var import_view2 = require("@codemirror/view");
var import_state2 = require("@codemirror/state");
var import_view3 = require("@codemirror/view");
var import_state3 = require("@codemirror/state");
var import_view4 = require("@codemirror/view");
var import_state4 = require("@codemirror/state");
var import_view5 = require("@codemirror/view");
var HANDLE_CLASS = "md-dragger-handle";
var EDITOR_CLASS = "md-dragger-editor";
function resolveConfig(config) {
  const raw = typeof config === "function" ? config() : config;
  if (!(raw.tabSize > 0)) {
    throw new Error(`mdDragger: config.tabSize must be positive, got ${String(raw.tabSize)}`);
  }
  if (!(raw.listIndentUnit > 0)) {
    throw new Error(`mdDragger: config.listIndentUnit must be positive, got ${String(raw.listIndentUnit)}`);
  }
  return raw;
}
function resolvePerView(option, view) {
  if (option === void 0) return void 0;
  return typeof option === "function" ? option(view) : option;
}
function isDraggerEnabled(options, view) {
  return options.enabled ? options.enabled(view) : true;
}
function resolveTabSize(options) {
  return resolveConfig(options.config).tabSize;
}
function resolveListIndentUnit(options) {
  return resolveConfig(options.config).listIndentUnit;
}
function resolveListIndentWidthPx(options, view) {
  const raw = typeof options.listIndentWidthPx === "function" ? options.listIndentWidthPx(view) : options.listIndentWidthPx;
  if (!Number.isFinite(raw) || raw < 0) {
    throw new Error(`mdDragger: listIndentWidthPx must be a finite non-negative number, got ${String(raw)}`);
  }
  return raw;
}
function contentLeft(options, view) {
  if (options.contentLeft !== void 0) {
    const raw = typeof options.contentLeft === "function" ? options.contentLeft(view) : options.contentLeft;
    if (!Number.isFinite(raw)) {
      throw new Error(`mdDragger: contentLeft must be a finite number, got ${String(raw)}`);
    }
    return raw;
  }
  return view.contentDOM.getBoundingClientRect().left;
}
function isHorizontalRuleLine(text) {
  if (!text) return false;
  const trimmed = text.trim();
  if (trimmed.length < 3) return false;
  return /^([-*_])(?:\s*\1){2,}$/.test(trimmed);
}
function isCalloutLine(text) {
  if (!text) return false;
  return /^(\s*> ?)+\s*\[!/.test(text.trimStart());
}
function isTableLine(text) {
  if (!text) return false;
  return text.trimStart().startsWith("|");
}
function isMathFenceLine(text) {
  if (!text) return false;
  return text.trimStart().startsWith("$$");
}
function isCodeFenceLine(text) {
  if (!text) return false;
  return text.trimStart().startsWith("```");
}
function isCommentFenceLine(text) {
  if (!text) return false;
  return text.trimStart().startsWith("%%");
}
function isSingleLineFence(text, marker) {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith(marker)) return false;
  return trimmed.slice(marker.length).includes(marker);
}
var FENCE_DEFS = [
  { type: "code-block", isMatch: isCodeFenceLine, keepUnclosed: true },
  { type: "math-block", isMatch: isMathFenceLine, allowSingleLineMarker: "$$" },
  { type: "comment", isMatch: isCommentFenceLine, allowSingleLineMarker: "%%" }
];
var fenceLazyScanCache = /* @__PURE__ */ new WeakMap();
function assignFenceRangeByLine(fenceByLine, type, startLine, endLine) {
  const entry = { type, range: { startLine, endLine } };
  for (let i = startLine; i <= endLine; i++) {
    fenceByLine.set(i, entry);
  }
}
function createFenceLazyScanState() {
  return {
    scannedUntilLine: 0,
    openFence: null,
    fullyScanned: false,
    fenceByLine: /* @__PURE__ */ new Map()
  };
}
function getFenceLazyScanState(doc) {
  const cached = fenceLazyScanCache.get(doc);
  if (cached) return cached;
  const created = createFenceLazyScanState();
  fenceLazyScanCache.set(doc, created);
  return created;
}
function scanFenceLine(state, lineNumber, text) {
  if (state.openFence) {
    if (state.openFence.isMatch(text)) {
      assignFenceRangeByLine(state.fenceByLine, state.openFence.type, state.openFence.startLine, lineNumber);
      state.openFence = null;
    }
    return;
  }
  for (const def of FENCE_DEFS) {
    if (!def.isMatch(text)) continue;
    if (def.allowSingleLineMarker && isSingleLineFence(text, def.allowSingleLineMarker)) {
      assignFenceRangeByLine(state.fenceByLine, def.type, lineNumber, lineNumber);
    } else {
      state.openFence = {
        type: def.type,
        startLine: lineNumber,
        isMatch: def.isMatch,
        keepUnclosed: def.keepUnclosed
      };
    }
    return;
  }
}
function finalizeFenceStateAtDocEnd(state, doc) {
  var _a;
  while (state.openFence && !state.openFence.keepUnclosed) {
    const resumeFrom = state.openFence.startLine + 1;
    state.openFence = null;
    for (let cursor = resumeFrom; cursor <= doc.lines; cursor++) {
      scanFenceLine(state, cursor, doc.line(cursor).text);
    }
  }
  if ((_a = state.openFence) == null ? void 0 : _a.keepUnclosed) {
    assignFenceRangeByLine(
      state.fenceByLine,
      state.openFence.type,
      state.openFence.startLine,
      state.openFence.startLine
    );
  }
  state.openFence = null;
  state.fullyScanned = true;
}
function ensureFenceScanComplete(doc) {
  const state = getFenceLazyScanState(doc);
  if (state.fullyScanned) return state;
  let cursor = state.scannedUntilLine + 1;
  while (cursor <= doc.lines) {
    scanFenceLine(state, cursor, doc.line(cursor).text);
    cursor++;
  }
  state.scannedUntilLine = Math.max(state.scannedUntilLine, cursor - 1);
  finalizeFenceStateAtDocEnd(state, doc);
  return state;
}
function findFencedBlock(doc, lineNumber) {
  var _a;
  if (lineNumber < 1 || lineNumber > doc.lines) return null;
  const state = ensureFenceScanComplete(doc);
  return (_a = state.fenceByLine.get(lineNumber)) != null ? _a : null;
}
function indentWidth(raw, tabSize) {
  let width = 0;
  for (const ch of raw) {
    width += ch === "	" ? tabSize : 1;
  }
  return width;
}
function splitQuote(line) {
  const match = line.match(/^(\s*> ?)+/);
  if (!match) return { prefix: "", depth: 0, rest: line };
  const prefix = match[0];
  return {
    prefix,
    depth: (prefix.match(/>/g) || []).length,
    rest: line.slice(prefix.length)
  };
}
function parseMarkerAndBody(rest) {
  var _a;
  const indentMatch = rest.match(/^(\s*)/);
  const indentRaw = (_a = indentMatch == null ? void 0 : indentMatch[1]) != null ? _a : "";
  const afterIndent = rest.slice(indentRaw.length);
  const headingMatch = afterIndent.match(/^(#{1,6})\s+/);
  if (headingMatch) {
    const text = headingMatch[0];
    const level = headingMatch[1].length;
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "heading", text, level },
      body: afterIndent.slice(text.length)
    };
  }
  if (isHorizontalRuleLine(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "hr", text: afterIndent },
      body: ""
    };
  }
  if (isCodeFenceLine(afterIndent)) {
    const info = afterIndent.replace(/^```\s*/, "").trim() || void 0;
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "fence", text: afterIndent, fence: "code", info },
      body: ""
    };
  }
  if (isMathFenceLine(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "fence", text: afterIndent, fence: "math" },
      body: ""
    };
  }
  if (isCommentFenceLine(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "fence", text: afterIndent, fence: "comment" },
      body: ""
    };
  }
  if (isTableLine(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "table-row", text: afterIndent },
      body: ""
    };
  }
  if (isCalloutLine(afterIndent) || /^\[![^\]]+\]/.test(afterIndent)) {
    const m = afterIndent.match(/^\[!([^\]]+)\]\s*/);
    if (m) {
      return {
        indent: { raw: indentRaw, width: 0 },
        marker: { kind: "callout", text: m[0], calloutType: m[1] },
        body: afterIndent.slice(m[0].length)
      };
    }
  }
  const taskMatch = afterIndent.match(/^([-*+])\s\[([ xX])\]\s+/);
  if (taskMatch) {
    const text = taskMatch[0];
    const checked = taskMatch[2] !== " ";
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "list", text, markerType: "task", checked },
      body: afterIndent.slice(text.length)
    };
  }
  const unorderedMatch = afterIndent.match(/^([-*+])\s+/);
  if (unorderedMatch) {
    const text = unorderedMatch[0];
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "list", text, markerType: "unordered" },
      body: afterIndent.slice(text.length)
    };
  }
  const orderedMatch = afterIndent.match(/^(\d+)[.)]\s+/);
  if (orderedMatch) {
    const text = orderedMatch[0];
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "list", text, markerType: "ordered" },
      body: afterIndent.slice(text.length)
    };
  }
  return {
    indent: { raw: indentRaw, width: 0 },
    marker: null,
    body: afterIndent
  };
}
function parseLine(text, tabSize) {
  const { prefix, depth, rest } = splitQuote(text);
  const { indent, marker, body } = parseMarkerAndBody(rest);
  return {
    raw: text,
    quote: { depth, prefix },
    indent: {
      raw: indent.raw,
      width: indentWidth(indent.raw, tabSize)
    },
    marker,
    body
  };
}
function isListLine(p) {
  var _a;
  return ((_a = p.marker) == null ? void 0 : _a.kind) === "list";
}
function listMarkerText(p) {
  var _a;
  return ((_a = p.marker) == null ? void 0 : _a.kind) === "list" ? p.marker.text : "";
}
function listMarkerType(p) {
  var _a;
  return ((_a = p.marker) == null ? void 0 : _a.kind) === "list" ? p.marker.markerType : null;
}
function formatIndent(width, tabSize, sample = " ") {
  const safeWidth = Math.max(0, width);
  if (safeWidth === 0) return "";
  if (sample.includes("	")) {
    const tabs = Math.floor(safeWidth / tabSize);
    const spaces = safeWidth - tabs * tabSize;
    return "	".repeat(tabs) + " ".repeat(spaces);
  }
  return " ".repeat(safeWidth);
}
var lineMapCache = /* @__PURE__ */ new WeakMap();
var EMPTY_LINE_META = {
  isEmpty: true,
  isList: false,
  isCallout: false,
  isTable: false,
  isHr: false,
  indentWidth: 0,
  leadWidth: 0,
  quoteDepth: 0
};
function createLineMetaFromText(text, tabSize) {
  const parsed = parseLine(text, tabSize);
  const isEmpty = text.trim().length === 0;
  const prefix = parsed.quote.prefix;
  return {
    isEmpty,
    isList: isListLine(parsed),
    isCallout: isCalloutLine(text),
    isTable: text.trimStart().startsWith("|"),
    isHr: isHorizontalRuleLine(text),
    indentWidth: parsed.indent.width,
    leadWidth: parsed.quote.depth > 0 ? indentWidth(prefix.slice(0, prefix.length - prefix.trimStart().length), tabSize) : parsed.indent.width,
    quoteDepth: parsed.quote.depth
  };
}
function listOwnsLine(list, line) {
  if (list.quoteDepth === 0 && line.quoteDepth > 0) return line.leadWidth > list.indentWidth;
  if (line.indentWidth <= list.indentWidth) return false;
  if (list.quoteDepth === 0) return true;
  return line.quoteDepth > 0 ? line.leadWidth >= list.leadWidth : line.leadWidth > list.leadWidth;
}
function createLineMetaArray(doc, tabSize) {
  var _a;
  const lineMeta = Array(doc.lines + 1);
  lineMeta[0] = EMPTY_LINE_META;
  for (let i = 1; i <= doc.lines; i++) {
    lineMeta[i] = createLineMetaFromText((_a = doc.line(i).text) != null ? _a : "", tabSize);
  }
  return lineMeta;
}
function buildLineMapIndexes(lineMeta, totalLines) {
  var _a, _b, _c;
  const prevNonEmpty = new Int32Array(totalLines + 2);
  const nextNonEmpty = new Int32Array(totalLines + 2);
  const prevListLine = new Int32Array(totalLines + 2);
  const listParentLine = new Int32Array(totalLines + 2);
  const listSubtreeEndLine = new Int32Array(totalLines + 2);
  let previous = 0;
  let previousList = 0;
  const listStack = [];
  for (let i = 1; i <= totalLines; i++) {
    const meta = (_a = lineMeta[i]) != null ? _a : EMPTY_LINE_META;
    if (!meta.isEmpty) {
      previous = i;
    }
    prevNonEmpty[i] = previous;
    if (meta.isEmpty) {
      prevListLine[i] = previousList;
      continue;
    }
    while (listStack.length > 0) {
      const topLine = listStack[listStack.length - 1];
      const topMeta = (_b = lineMeta[topLine]) != null ? _b : EMPTY_LINE_META;
      if (listOwnsLine(topMeta, meta)) {
        break;
      }
      listStack.pop();
    }
    for (const ancestorLine of listStack) {
      listSubtreeEndLine[ancestorLine] = i;
    }
    prevListLine[i] = previousList;
    if (!meta.isList) {
      continue;
    }
    listParentLine[i] = listStack.length > 0 ? listStack[listStack.length - 1] : 0;
    listSubtreeEndLine[i] = i;
    listStack.push(i);
    previousList = i;
  }
  let next = 0;
  for (let i = totalLines; i >= 1; i--) {
    const meta = (_c = lineMeta[i]) != null ? _c : EMPTY_LINE_META;
    if (!meta.isEmpty) {
      next = i;
    }
    nextNonEmpty[i] = next;
  }
  return {
    prevNonEmpty,
    nextNonEmpty,
    prevListLine,
    listParentLine,
    listSubtreeEndLine
  };
}
function createLineMapFromMeta(doc, tabSize, lineMeta) {
  const indexes = buildLineMapIndexes(lineMeta, doc.lines);
  return {
    doc,
    lineMeta,
    prevNonEmpty: indexes.prevNonEmpty,
    nextNonEmpty: indexes.nextNonEmpty,
    prevListLine: indexes.prevListLine,
    listParentLine: indexes.listParentLine,
    listSubtreeEndLine: indexes.listSubtreeEndLine,
    tabSize
  };
}
function buildLineMap(doc, options) {
  const tabSize = options.tabSize;
  const lineMeta = createLineMetaArray(doc, tabSize);
  return createLineMapFromMeta(doc, tabSize, lineMeta);
}
function getCachedLineMapForDoc(doc, tabSize) {
  var _a, _b;
  if (!doc || typeof doc !== "object") return null;
  return (_b = (_a = lineMapCache.get(doc)) == null ? void 0 : _a.get(tabSize)) != null ? _b : null;
}
function setCachedLineMapForDoc(doc, tabSize, lineMap) {
  const byTabSize = lineMapCache.get(doc);
  if (byTabSize) {
    byTabSize.set(tabSize, lineMap);
    return;
  }
  lineMapCache.set(doc, /* @__PURE__ */ new Map([[tabSize, lineMap]]));
}
function getLineMap(doc, options) {
  const tabSize = options.tabSize;
  if (!doc || typeof doc !== "object") {
    return buildLineMap(doc, { tabSize });
  }
  const cached = getCachedLineMapForDoc(doc, tabSize);
  if (cached) {
    return cached;
  }
  const built = buildLineMap(doc, { tabSize });
  setCachedLineMapForDoc(doc, tabSize, built);
  return built;
}
function peekCachedLineMap(doc, options) {
  const tabSize = options.tabSize;
  if (!doc || typeof doc !== "object") return null;
  return getCachedLineMapForDoc(doc, tabSize);
}
function getLineMetaAt(lineMap, lineNumber) {
  var _a;
  if (lineNumber < 1 || lineNumber >= lineMap.lineMeta.length) return null;
  return (_a = lineMap.lineMeta[lineNumber]) != null ? _a : null;
}
function listLineAtOrAbove(lineMap, lineNumber) {
  if (lineMap.doc.lines <= 0) return null;
  const clamped = Math.max(1, Math.min(lineMap.doc.lines, lineNumber));
  const meta = getLineMetaAt(lineMap, clamped);
  if (meta == null ? void 0 : meta.isList) return clamped;
  const prevListLine = lineMap.prevListLine[clamped];
  return prevListLine > 0 ? prevListLine : null;
}
function listItemContaining(lineMap, line, parentLine) {
  if (line < 1 || line > lineMap.doc.lines) return null;
  let head = lineMap.lineMeta[line].isList ? line : lineMap.prevListLine[line];
  while (head > 0 && lineMap.listSubtreeEndLine[head] < line) head = lineMap.listParentLine[head];
  while (head > 0 && lineMap.listParentLine[head] !== parentLine) head = lineMap.listParentLine[head];
  return head > 0 ? head : null;
}
function quoteRunAt(lineMap, line) {
  let startLine = line;
  while (startLine > 1 && lineMap.lineMeta[startLine - 1].quoteDepth > 0) startLine--;
  let endLine = line;
  while (endLine < lineMap.doc.lines && lineMap.lineMeta[endLine + 1].quoteDepth > 0) endLine++;
  return { startLine, endLine };
}
function detectBlockType(lineText, tabSize) {
  var _a, _b, _c, _d, _e, _f;
  const p = parseLine(lineText, tabSize);
  if (((_a = p.marker) == null ? void 0 : _a.kind) === "heading") return "heading";
  if (((_b = p.marker) == null ? void 0 : _b.kind) === "hr") return "hr";
  if (((_c = p.marker) == null ? void 0 : _c.kind) === "list") return "list-item";
  if (((_d = p.marker) == null ? void 0 : _d.kind) === "fence") {
    if (p.marker.fence === "code") return "code-block";
    if (p.marker.fence === "math") return "math-block";
    if (p.marker.fence === "comment") return "comment";
  }
  if (((_e = p.marker) == null ? void 0 : _e.kind) === "table-row") return "table";
  if (((_f = p.marker) == null ? void 0 : _f.kind) === "callout") return "callout";
  if (p.quote.depth > 0) return "blockquote";
  if (p.body.trim().length === 0 && !p.marker) return "unknown";
  return "paragraph";
}
function isCalloutHeaderLine(text, tabSize) {
  var _a;
  return ((_a = parseLine(text, tabSize).marker) == null ? void 0 : _a.kind) === "callout";
}
function isInsideCalloutContainer(doc, lineNumber, depth, tabSize) {
  var _a;
  for (let i = lineNumber; i >= 1; i--) {
    const text = doc.line(i).text;
    const p = parseLine(text, tabSize);
    if (p.quote.depth === 0 || p.quote.depth < depth) break;
    if (((_a = p.marker) == null ? void 0 : _a.kind) === "callout" || isCalloutHeaderLine(text, tabSize)) return true;
  }
  return false;
}
function blockquoteContainerRange(doc, lineNumber, depth, tabSize) {
  let startLine = lineNumber;
  for (let i = lineNumber - 1; i >= 1; i--) {
    const d = parseLine(doc.line(i).text, tabSize).quote.depth;
    if (d === 0 || d < depth) break;
    startLine = i;
  }
  let endLine = lineNumber;
  for (let i = lineNumber + 1; i <= doc.lines; i++) {
    const d = parseLine(doc.line(i).text, tabSize).quote.depth;
    if (d === 0 || d < depth) break;
    endLine = i;
  }
  return { startLine, endLine };
}
function getListItemSubtreeRange(doc, lineNumber, tabSize) {
  const item = createLineMetaFromText(doc.line(lineNumber).text, tabSize);
  let endLine = lineNumber;
  for (let i = lineNumber + 1; i <= doc.lines; i++) {
    const next = createLineMetaFromText(doc.line(i).text, tabSize);
    if (next.isEmpty) continue;
    if (!listOwnsLine(item, next)) break;
    endLine = i;
  }
  return { startLine: lineNumber, endLine };
}
var blockDetectionCache = /* @__PURE__ */ new WeakMap();
var LINE_MAP_EAGER_MAX = 3e4;
var YAML_FENCE_RE = /^-{3}\s*$/;
var yamlEndCache = /* @__PURE__ */ new WeakMap();
function frontmatterEndLine(doc) {
  const cached = yamlEndCache.get(doc);
  if (cached !== void 0) return cached;
  let endLine = 0;
  if (doc.lines >= 2 && YAML_FENCE_RE.test(doc.line(1).text)) {
    for (let i = 2; i <= doc.lines; i++) {
      if (YAML_FENCE_RE.test(doc.line(i).text)) {
        endLine = i;
        break;
      }
    }
  }
  yamlEndCache.set(doc, endLine);
  return endLine;
}
function inheritFrontmatterEnd(derived, from) {
  yamlEndCache.set(derived, frontmatterEndLine(from));
}
function inYamlFrontmatter(doc, lineNumber) {
  const endLine = frontmatterEndLine(doc);
  return endLine > 0 && lineNumber >= 1 && lineNumber <= endLine;
}
function detectBlockUncached(doc, lineNumber, tabSize) {
  if (lineNumber < 1 || lineNumber > doc.lines) {
    return null;
  }
  if (inYamlFrontmatter(doc, lineNumber)) {
    return null;
  }
  const fenced = findFencedBlock(doc, lineNumber);
  if (fenced) {
    return {
      type: fenced.type,
      lines: { startLine: fenced.range.startLine, endLine: fenced.range.endLine }
    };
  }
  const lineText = doc.line(lineNumber).text;
  let blockType = detectBlockType(lineText, tabSize);
  if (blockType === "unknown") {
    return null;
  }
  let startLine = lineNumber;
  let endLine = lineNumber;
  if (blockType === "list-item") {
    let lineMap = peekCachedLineMap(doc, { tabSize });
    if (!lineMap && doc.lines <= LINE_MAP_EAGER_MAX) {
      lineMap = getLineMap(doc, { tabSize });
    }
    const lineMeta = lineMap ? getLineMetaAt(lineMap, lineNumber) : null;
    const subtreeEndLine = (lineMeta == null ? void 0 : lineMeta.isList) && lineMap ? lineMap.listSubtreeEndLine[lineNumber] : 0;
    if (subtreeEndLine >= lineNumber) {
      endLine = subtreeEndLine;
    } else {
      endLine = getListItemSubtreeRange(doc, lineNumber, tabSize).endLine;
    }
  }
  if (blockType === "blockquote" || blockType === "callout") {
    const quoteDepth = parseLine(lineText, tabSize).quote.depth;
    const inCallout = blockType === "callout" || isInsideCalloutContainer(doc, lineNumber, quoteDepth, tabSize);
    if (inCallout) {
      const range = blockquoteContainerRange(doc, lineNumber, quoteDepth, tabSize);
      startLine = range.startLine;
      endLine = range.endLine;
      blockType = "callout";
    } else {
      startLine = lineNumber;
      endLine = lineNumber;
      blockType = "blockquote";
    }
  }
  if (blockType === "table") {
    for (let i = lineNumber - 1; i >= 1; i--) {
      if (isTableLine(doc.line(i).text)) startLine = i;
      else break;
    }
    for (let i = lineNumber + 1; i <= doc.lines; i++) {
      if (isTableLine(doc.line(i).text)) endLine = i;
      else break;
    }
  }
  return {
    type: blockType,
    lines: { startLine, endLine }
  };
}
function detectBlock(doc, lineNumber, options) {
  var _a;
  const tabSize = options.tabSize;
  let cacheByTabSize = blockDetectionCache.get(doc);
  if (!cacheByTabSize) {
    cacheByTabSize = /* @__PURE__ */ new Map();
    blockDetectionCache.set(doc, cacheByTabSize);
  }
  let perDocCache = cacheByTabSize.get(tabSize);
  if (!perDocCache) {
    perDocCache = /* @__PURE__ */ new Map();
    cacheByTabSize.set(tabSize, perDocCache);
  }
  if (perDocCache.has(lineNumber)) {
    return (_a = perDocCache.get(lineNumber)) != null ? _a : null;
  }
  const block = detectBlockUncached(doc, lineNumber, tabSize);
  perDocCache.set(lineNumber, block);
  return block;
}
function formatBlockContent(contentLines, target) {
  var _a;
  const formattedLines = contentLines.map((line, index) => {
    if (!target.linePrefix) return `${line.indentRaw}${line.body}`;
    const prefix = target.linePrefix.replace("${ordinal}", String(index + 1));
    return `${line.indentRaw}${prefix}${line.body}`;
  });
  const content = formattedLines.join("\n");
  const vars = (_a = target.variables) != null ? _a : {};
  return target.template.replace(
    /\$\{([a-zA-Z0-9_-]+)\}/g,
    (_, key) => {
      var _a2;
      return key === "content" ? content : (_a2 = vars[key]) != null ? _a2 : "";
    }
  );
}
var ATOMIC_INTERIOR = /* @__PURE__ */ new Map([
  ["code-block", "inside_code_block"],
  ["math-block", "inside_math_block"],
  ["comment", "inside_comment_block"],
  ["table", "inside_table"]
]);
function canonicalSeam(doc, line, options) {
  const { lineMap } = options;
  const seam = Math.max(1, Math.min(doc.lines + 1, line));
  if (seam <= frontmatterEndLine(doc)) return seam;
  if (seam <= doc.lines && lineMap.lineMeta[seam].isEmpty && seam > 1) {
    const above = lineMap.prevNonEmpty[seam - 1];
    const block = above > 0 ? detectBlock(doc, above, { tabSize: lineMap.tabSize }) : null;
    if (block && ATOMIC_INTERIOR.has(block.type) && block.lines.endLine >= seam) return seam;
  }
  const next = seam <= doc.lines ? lineMap.nextNonEmpty[seam] : 0;
  return next > 0 ? next : doc.lines + 1;
}
function gapAt(doc, line, options) {
  const seam = canonicalSeam(doc, line, options);
  const frontmatterEnd = frontmatterEndLine(doc);
  if (seam <= frontmatterEnd) {
    return { type: "interior", reason: "inside_frontmatter", region: { startLine: 1, endLine: frontmatterEnd } };
  }
  const aboveLine = seam > 1 ? options.lineMap.prevNonEmpty[seam - 1] : 0;
  const above = aboveLine > frontmatterEnd ? blockAt(doc, aboveLine, options) : null;
  const below = seam <= doc.lines ? blockAt(doc, seam, options) : null;
  for (const block of [above, below]) {
    const reason = block && ATOMIC_INTERIOR.get(block.type);
    if (reason && block.lines.startLine < seam && block.lines.endLine >= seam) {
      return { type: "interior", reason, region: block.lines };
    }
  }
  return { type: "gap", gap: { seam, above, below, blankLines: above && below ? seam - aboveLine - 1 : 0 } };
}
function blockAt(doc, line, options) {
  const block = detectBlock(doc, line, options);
  if (!block) throw new Error(`md-dragger: no block at non-blank line ${line}`);
  return block;
}
var ADAPTABLE_BLOCKS = /* @__PURE__ */ new Set([
  "paragraph",
  "heading",
  "list-item",
  "blockquote"
  /* Blockquote */
]);
function itemText(line, tabSize) {
  var _a, _b, _c;
  const parsed = parseLine(line, tabSize);
  if (((_a = parsed.marker) == null ? void 0 : _a.kind) === "heading") return parsed.body;
  return `${(_c = (_b = parsed.marker) == null ? void 0 : _b.text) != null ? _c : ""}${parsed.body}`;
}
function convertsToItems(payload, tabSize) {
  return payload.blocks.every((block) => block.type !== "list-item" && ADAPTABLE_BLOCKS.has(block.type)) && payload.content.split("\n").some((line) => itemText(line, tabSize).trim().length > 0);
}
function listConversion(payload, gap, parent, options) {
  var _a, _b;
  const { lineMap, tabSize } = options;
  if (!convertsToItems(payload, tabSize)) return null;
  const { lineMeta } = lineMap;
  const aboveLine = gap.above ? lineMap.prevNonEmpty[gap.seam - 1] : 0;
  const between = aboveLine > 0 && gap.below !== null && gap.blankLines === 0;
  if (between && lineMeta[aboveLine].quoteDepth > 0 && lineMeta[gap.seam].quoteDepth > 0) return null;
  let head = null;
  if ((parent == null ? void 0 : parent.type) === "list-item") {
    const parentLine = parent.lines.startLine;
    const child = (line) => {
      const item = line > 0 ? listItemContaining(lineMap, line, parentLine) : null;
      return item !== null && lineMeta[item].quoteDepth === 0 ? item : null;
    };
    const below = gap.below !== null && child(gap.seam) === gap.seam ? gap.seam : null;
    head = (_b = (_a = child(aboveLine)) != null ? _a : below) != null ? _b : parentLine;
  } else if (aboveLine > 0 && gap.below) {
    const item = listItemContaining(lineMap, aboveLine, 0);
    const inSubtree = item !== null && lineMap.listSubtreeEndLine[item] >= gap.seam;
    const intoList = between && lineMeta[gap.seam].isList && lineMeta[gap.seam].quoteDepth === 0;
    if (inSubtree || intoList) head = item;
  }
  if (head === null || lineMeta[head].quoteDepth > 0) return null;
  const { marker } = parseLine(lineMap.doc.line(head).text, tabSize);
  if ((marker == null ? void 0 : marker.kind) !== "list") throw new Error(`md-dragger: list line ${head} has no list marker`);
  if (marker.markerType === "ordered") return "${ordinal}. ";
  const bullet = marker.text.trimStart()[0];
  return marker.markerType === "task" ? `${bullet} [ ] ` : `${bullet} `;
}
function canDropAt(payload, gap, options) {
  if (!gap.above || !gap.below) return { allowDrop: true };
  const { lineMap, tabSize, sourceDoc } = options;
  const { blocks } = payload;
  const aboveLine = gap.seam - gap.blankLines - 1;
  const quoteDepth = (block) => parseLine(sourceDoc.line(block.lines.startLine).text, tabSize).quote.depth;
  const item = listItemContaining(lineMap, aboveLine, 0);
  if (item !== null && lineMap.lineMeta[item].quoteDepth === 0 && lineMap.listSubtreeEndLine[item] >= gap.seam && !blocks.every((block) => block.type === "list-item" && quoteDepth(block) === 0) && listConversion(payload, gap, null, { lineMap, tabSize }) === null) {
    return {
      allowDrop: false,
      rejectReason: "inside_list",
      region: { startLine: item, endLine: lineMap.listSubtreeEndLine[item] }
    };
  }
  const depth = lineMap.lineMeta[aboveLine].quoteDepth;
  if (gap.blankLines === 0 && depth > 0 && lineMap.lineMeta[gap.seam].quoteDepth > 0) {
    const joinsRun = gap.above.type === "blockquote" && gap.below.type === "blockquote" && lineMap.lineMeta[gap.seam].quoteDepth === depth && !calloutCovers(lineMap.doc, aboveLine, gap.seam, { lineMap, tabSize }) && !payload.content.split("\n").some((line) => line.trim().length === 0) && blocks.every((block) => block.type === "blockquote" && quoteDepth(block) === depth);
    if (!joinsRun) {
      return { allowDrop: false, rejectReason: "inside_quote_run", region: quoteRunAt(lineMap, aboveLine) };
    }
  }
  return { allowDrop: true };
}
function isNestedBlock(doc, block, options) {
  const start = block.lines.startLine;
  if (start > 1 && calloutCovers(doc, start - 1, start, options)) return true;
  const { lineMeta } = options.lineMap;
  const item = listItemContaining(options.lineMap, start, 0);
  return item !== null && (block.type !== "list-item" || lineMeta[item].quoteDepth !== lineMeta[start].quoteDepth);
}
function calloutCovers(doc, top, bottom, options) {
  const { lineMeta } = options.lineMap;
  for (let line = top; line >= 1 && lineMeta[line].quoteDepth > 0; line--) {
    if (!lineMeta[line].isCallout) continue;
    const callout = detectBlock(doc, line, options);
    if ((callout == null ? void 0 : callout.type) === "callout" && callout.lines.endLine >= bottom) return true;
  }
  return false;
}
var CLOSED = /* @__PURE__ */ new Set([
  "heading",
  "hr",
  "code-block",
  "math-block",
  "table"
  /* Table */
]);
function needsBlankLine(upper, lower) {
  if (lower.type === "table") return true;
  if (upper.type === lower.type) {
    switch (upper.type) {
      // A list child line followed by a root line would be a lazy continuation.
      case "paragraph":
        return upper.line.indent.width !== lower.line.indent.width;
      // A quote or list line of another quote depth would lazily continue the upper one or merge into its quote.
      case "blockquote":
      case "list-item":
        return upper.line.quote.depth !== lower.line.quote.depth;
    }
  }
  if (CLOSED.has(upper.type)) return false;
  switch (lower.type) {
    case "heading":
    case "code-block":
    case "math-block":
      return false;
    case "list-item": {
      const marker = lower.line.marker;
      if ((marker == null ? void 0 : marker.kind) !== "list") return false;
      if (marker.markerType !== "task" && lower.line.body.trim().length === 0) return true;
      return marker.markerType === "ordered" && Number.parseInt(marker.text, 10) !== 1;
    }
    // Under a quoted line (a quote, a callout, or a list item inside one) the two would merge into one quote.
    case "blockquote":
    case "callout":
      return upper.line.quote.depth > 0;
    default:
      return true;
  }
}
function isStandalone(doc, block, options) {
  const { startLine, endLine } = block.lines;
  if (block.type === "paragraph" || block.type === "blockquote") {
    const run = runLines(doc, startLine, { lineMap: options.lineMap, tabSize: options.lineMap.tabSize });
    return run.startLine === startLine && run.endLine === endLine;
  }
  const { lineMeta } = options.lineMap;
  const above = startLine - 1 <= frontmatterEndLine(doc) || lineMeta[startLine - 1].isEmpty;
  const below = endLine >= doc.lines || lineMeta[endLine + 1].isEmpty;
  return above && below;
}
function runLines(doc, line, options) {
  const own = runKind(doc, line, options);
  const frontmatterEnd = frontmatterEndLine(doc);
  const joins = (other) => other > frontmatterEnd && other <= doc.lines && !options.lineMap.lineMeta[other].isEmpty && runKind(doc, other, options) === own;
  let startLine = line;
  while (joins(startLine - 1)) startLine--;
  let endLine = line;
  while (joins(endLine + 1)) endLine++;
  return { startLine, endLine };
}
function facingAt(doc, line, options) {
  return { type: blockAt(doc, line, options).type, line: parseLine(doc.line(line).text, options.tabSize) };
}
function runKind(doc, line, options) {
  var _a;
  const { lineMap } = options;
  const item = listItemContaining(lineMap, line, 0);
  if (item !== null) return lineMap.lineMeta[item].quoteDepth === 0 ? "list" : null;
  const type = (_a = detectBlock(doc, line, options)) == null ? void 0 : _a.type;
  if (type === "paragraph") return `paragraph@${lineMap.lineMeta[line].indentWidth}`;
  if (type === "blockquote") return `quote@${lineMap.lineMeta[line].quoteDepth}`;
  return null;
}
function isLinePayloadEnd(end) {
  const line = end.selected === "paragraph" || end.selected === "blockquote";
  return line && end.run !== null && end.run !== "list" && !end.standalone;
}
function insertIntoGap(doc, gap, payload, options) {
  const { lineMap, tabSize } = options;
  const { text } = payload;
  const textLines = text.split("\n");
  const ends = {
    top: { ...payload.first, facing: { type: payload.first.type, line: parseLine(textLines[0], tabSize) } },
    bottom: {
      ...payload.last,
      facing: { type: payload.last.type, line: parseLine(textLines[textLines.length - 1], tabSize) }
    }
  };
  const aboveLine = gap.above ? lineMap.prevNonEmpty[gap.seam - 1] : 0;
  const edge = gap.above === null || gap.below === null;
  const spacing = (side, block, line) => {
    if (options.zone === (side === "top" ? "joinAbove" : "joinBelow")) return 0;
    const s = sideSpacing(
      doc,
      gap,
      side,
      { block, line, facing: facingAt(doc, line, options) },
      ends[side],
      options
    );
    return s !== null && options.zone === "apart" && edge && isLinePayloadEnd(ends[side]) ? Math.max(s, 1) : s;
  };
  if (gap.above && gap.below) {
    const k = gap.blankLines;
    const awayFromJoin = (s) => s === null ? k : Math.max(s, k);
    const sBot = options.zone === "joinAbove" ? awayFromJoin(spacing("bottom", gap.below, gap.seam)) : spacing("bottom", gap.below, gap.seam);
    const head = ends.top.facing.line;
    const joinsRunBelow = sBot === 0 && continuesOrderedRun(head, facingAt(doc, gap.seam, options).line) && textLines.every((line) => continuesOrderedRun(head, parseLine(line, tabSize)));
    if (joinsRunBelow) ends.top.facing = asRunHead(ends.top.facing);
    const sTop = options.zone === "joinBelow" ? awayFromJoin(spacing("top", gap.above, aboveLine)) : spacing("top", gap.above, aboveLine);
    const pointer = Math.max(0, Math.min(k, options.line - aboveLine - 1));
    const x = options.zone === "apart" && k >= 2 ? Math.max(1, Math.min(k - 1, pointer)) : pointer;
    const kept = sTop !== null ? Math.min(sTop, k) : sBot !== null ? Math.max(k - Math.min(sBot, k), Math.min(1, k)) : x;
    const top = sTop != null ? sTop : Math.max(kept, 1);
    const bottom = sBot != null ? sBot : Math.max(k - kept, 1);
    if (top + bottom < k) {
      throw new Error(`md-dragger: ${top} + ${bottom} blank lines cannot hold a gap of ${k}`);
    }
    const at = doc.line(aboveLine + 1 + kept).from;
    return insertAt(at, `${"\n".repeat(top - kept)}${text}
${"\n".repeat(bottom - (k - kept))}`);
  }
  const edgeSpacing = (side, block, line) => {
    const s = spacing(side, block, line);
    if (s === null) throw new Error(`md-dragger: the ${side} side of an edge has no blank lines to take`);
    return s;
  };
  if (gap.below) {
    return insertAt(doc.line(gap.seam).from, `${text}
${"\n".repeat(edgeSpacing("bottom", gap.below, gap.seam))}`);
  }
  if (gap.above) {
    return insertAt(doc.line(aboveLine).to, `
${"\n".repeat(edgeSpacing("top", gap.above, aboveLine))}${text}`);
  }
  if (doc.length === 0) return insertAt(0, text);
  const frontmatterEnd = frontmatterEndLine(doc);
  if (frontmatterEnd === doc.lines) return insertAt(doc.length, `
${text}`);
  return insertAt(doc.line(frontmatterEnd + 1).from, `${text}
`);
}
function insertAt(pos, insert) {
  return { from: pos, to: pos, insert };
}
function sideSpacing(doc, gap, side, neighbour, end, options) {
  var _a, _b;
  const { lineMap } = options;
  const interior = gap.above !== null && gap.below !== null;
  const k = interior ? gap.blankLines : 0;
  const upper = side === "top" ? neighbour.facing : end.facing;
  const lower = side === "top" ? end.facing : neighbour.facing;
  const neighbourRun = runKind(doc, neighbour.line, options);
  if (end.run === "list" && neighbourRun === "list") {
    const parentLine = (_b = (_a = options.parent) == null ? void 0 : _a.lines.startLine) != null ? _b : 0;
    const otherLine = side === "top" ? gap.seam : gap.seam - gap.blankLines - 1;
    const both = interior && listItemOutsideQuote(lineMap, otherLine, parentLine) !== null;
    const item = listItemOutsideQuote(lineMap, neighbour.line, parentLine);
    if (item === null && !(side === "top" && options.parent && !both) && k > 0) return null;
    const spacing = item !== null && !both ? listJoinSpacing(lineMap, item, side, parentLine) : side === "top" && options.parent && !both ? 0 : k;
    const adopts = side === "bottom" && upper.type === "list-item" && upper.line.quote.depth === 0 && lower.type === "paragraph";
    const lead = ({ line: { quote } }) => indentWidth(quote.prefix.slice(0, quote.prefix.length - quote.prefix.trimStart().length), options.tabSize);
    const joinsQuote = upper.line.quote.depth > 0 && lower.line.quote.depth > 0 && lead(lower) >= lead(upper) && !options.fromQuote(neighbour.line);
    return spacing === 0 && (joinsQuote || !adopts && needsBlankLine(upper, lower)) ? 1 : spacing;
  }
  if (interior && k === 0 && lineMap.lineMeta[gap.seam - 1].quoteDepth > 0 && lineMap.lineMeta[gap.seam].quoteDepth > 0) {
    return 0;
  }
  if (k > 0) return null;
  if (upper.line.quote.depth > 0 && lower.line.quote.depth > 0 && !options.fromQuote(neighbour.line)) return 1;
  if (end.standalone || needsBlankLine(upper, lower)) return 1;
  const sameKind = end.run !== null && end.run !== "list" && end.run === neighbourRun;
  return sameKind && options.standalone(neighbour.block) ? 1 : 0;
}
function listJoinSpacing(lineMap, item, side, parentLine) {
  if (side === "top") {
    const previous = lineMap.prevNonEmpty[item - 1];
    return previous > 0 && listItemOutsideQuote(lineMap, previous, parentLine) !== null ? item - previous - 1 : 0;
  }
  const end = lineMap.listSubtreeEndLine[item];
  const next = lineMap.nextNonEmpty[end + 1];
  return next > 0 && listItemOutsideQuote(lineMap, next, parentLine) === next ? next - end - 1 : 0;
}
function listItemOutsideQuote(lineMap, line, parentLine) {
  const outermost = listItemContaining(lineMap, line, 0);
  if (outermost === null || lineMap.lineMeta[outermost].quoteDepth > 0) return null;
  return listItemContaining(lineMap, line, parentLine);
}
function removeSegment(doc, segment, options) {
  const { lineMap } = options;
  const { startLine, endLine } = segment;
  const line = (n) => doc.line(n);
  const aboveLine = startLine > 1 ? lineMap.prevNonEmpty[startLine - 1] : 0;
  const upper = aboveLine > frontmatterEndLine(doc) ? aboveLine : 0;
  const lower = endLine < doc.lines ? lineMap.nextNonEmpty[endLine + 1] : 0;
  if (upper > 0 && lower > 0) {
    const blankAbove = startLine - upper - 1;
    const blankBelow = lower - endLine - 1;
    const lowerFacing = facingAt(doc, lower, options);
    const inheritsHead = options.renumbers && continuesOrderedRun(parseLine(line(startLine).text, options.tabSize), lowerFacing.line);
    const upperFacing = facingAt(doc, upper, options);
    const collapsed = collapsedBlankLines(
      doc,
      {
        upper: upperFacing,
        lower: inheritsHead ? asRunHead(lowerFacing) : lowerFacing,
        blankAbove,
        blankBelow,
        removed: segment
      },
      options
    );
    const blanks = Array.from({ length: lower - upper - 1 }, (_, i) => upper + 1 + i).filter(
      (n) => lineMap.lineMeta[n].isEmpty
    );
    const blankBetween = blanks.length > 0;
    const blankOutsideBlocks = blanks.some(
      (n) => options.blocks.every((block) => n < block.lines.startLine || n > block.lines.endLine)
    );
    const parse = (text) => parseLine(text, options.tabSize);
    const startsOrderedList = (options.renumbers ? lowerFacing.line.body.trim().length === 0 && blankBetween : lowerFacing.line.indent.width <= upperFacing.line.indent.width) && startsListUnderList(doc, upper, lowerFacing.line, parse);
    const startsBulletList = blankOutsideBlocks && startsEmptyBulletListUnderList(doc, upper, lowerFacing.line, parse);
    const keepsApart = lowerFacing.line.quote.depth === 0 && (startsOrderedList || startsBulletList);
    const kept = collapsed === 0 && keepsApart ? 1 : collapsed;
    if (kept === 1 && blankAbove === 0 && blankBelow === 0) {
      return deleteRange(line(startLine).from, line(endLine).to);
    }
    const keepBelow = kept === blankBelow;
    const from = keepBelow ? startLine - blankAbove : startLine;
    const to = keepBelow ? endLine : endLine + blankBelow;
    return deleteRange(line(from).from, line(to + 1).from);
  }
  if (lower > 0) return deleteRange(line(startLine).from, line(lower).from);
  if (upper > 0) {
    return endLine < doc.lines ? deleteRange(line(upper + 1).from, line(endLine + 1).from) : deleteRange(line(upper).to, doc.length);
  }
  if (endLine < doc.lines) return deleteRange(line(startLine).from, line(endLine + 1).from);
  return startLine > 1 ? deleteRange(line(startLine - 1).to, doc.length) : deleteRange(0, doc.length);
}
function deleteRange(from, to) {
  return { from, to, insert: "" };
}
function collapsedBlankLines(doc, hole, options) {
  const { blankAbove, blankBelow, removed } = hole;
  const upper = removed.startLine - 1 - blankAbove;
  const lower = removed.endLine + 1 + blankBelow;
  const inList = runKind(doc, upper, options) === "list" && runKind(doc, lower, options) === "list";
  if (blankAbove !== blankBelow && inList) {
    const { lineMap } = options;
    const kind = listBoundary(lineMap, upper, lower);
    const above = kind === listBoundary(lineMap, upper, removed.startLine);
    const below = kind === listBoundary(lineMap, removed.endLine, lower);
    if (above !== below) return above ? blankAbove : blankBelow;
  }
  if (blankAbove > 0 || blankBelow > 0) return Math.max(blankAbove, blankBelow);
  if (calloutCovers(doc, upper, lower, options)) return 0;
  const quoted = hole.upper.line.quote.depth > 0 && hole.lower.line.quote.depth > 0;
  if (quoted && quoteRunAt(options.lineMap, upper).endLine < lower) return 1;
  if (quoted && [hole.upper, hole.lower].some((f) => f.line.marker === null && f.line.body.trim().length === 0)) {
    return 0;
  }
  const ownParagraph = (line) => {
    var _a;
    return options.lineMap.lineMeta[line].indentWidth > hole.upper.line.indent.width && ((_a = detectBlock(doc, line, options)) == null ? void 0 : _a.type) === "paragraph";
  };
  const removedLines = Array.from(
    { length: removed.endLine - removed.startLine + 1 },
    (_, i) => removed.startLine + i
  );
  if (hole.upper.type === "list-item" && [lower, ...removedLines].every(ownParagraph)) return 0;
  if (needsBlankLine(hole.upper, hole.lower)) return 1;
  const run = runKind(doc, upper, options);
  if (run === null || run === "list" || run !== runKind(doc, lower, options)) return 0;
  for (let line = removed.startLine; line <= removed.endLine; line++) {
    if (options.lineMap.lineMeta[line].isEmpty || runKind(doc, line, options) !== run) return 1;
  }
  return 0;
}
function listBoundary(lineMap, upper, lower) {
  let item = lineMap.lineMeta[upper].isList ? upper : lineMap.prevListLine[upper];
  while (item > 0 && lineMap.listSubtreeEndLine[item] < lower) item = lineMap.listParentLine[item];
  return `${item}:${item === upper}`;
}
function continuesOrderedRun(head, line) {
  const isOrdered = (p) => {
    var _a;
    return ((_a = p.marker) == null ? void 0 : _a.kind) === "list" && p.marker.markerType === "ordered";
  };
  return isOrdered(head) && isOrdered(line) && head.indent.width === line.indent.width && head.quote.depth === line.quote.depth;
}
function startsListUnderList(doc, above, item, parse) {
  if (above < 1) return false;
  if (listMarkerType(item) !== "ordered") return false;
  if (Number.parseInt(listMarkerText(item), 10) === 1 && item.body.trim().length > 0) return false;
  if (!isListLine(parse(doc.line(above).text))) return false;
  for (let n = above; n >= 1; n--) {
    const text = doc.line(n).text;
    if (text.trim().length === 0) continue;
    const line = parse(text);
    if (line.quote.depth !== item.quote.depth) return false;
    if (line.indent.width > item.indent.width) continue;
    return !continuesOrderedRun(line, item);
  }
  return true;
}
function startsEmptyBulletListUnderList(doc, above, item, parse) {
  if (listMarkerType(item) !== "unordered" || item.body.trim().length > 0) return false;
  if (!isListLine(parse(doc.line(above).text))) return false;
  for (let n = above; n >= 1; n--) {
    const text = doc.line(n).text;
    if (text.trim().length === 0) continue;
    const line = parse(text);
    if (line.quote.depth !== item.quote.depth) return true;
    if (line.indent.width > item.indent.width) continue;
    const type = listMarkerType(line);
    return line.indent.width < item.indent.width || type !== "unordered" && type !== "task";
  }
  return true;
}
function asRunHead(facing) {
  const { marker } = facing.line;
  if ((marker == null ? void 0 : marker.kind) !== "list") return facing;
  return { ...facing, line: { ...facing.line, marker: { ...marker, text: "1. " } } };
}
function getSourceListBase(lines, parse, tabSize, byLead) {
  for (const line of lines) {
    const parsed = parse(line);
    if (isListLine(parsed)) {
      const { prefix, depth } = parsed.quote;
      if (byLead && depth > 0) {
        const lead = prefix.slice(0, prefix.length - prefix.trimStart().length);
        return { indentWidth: indentWidth(lead, tabSize), indentRaw: lead, quoteDepth: 0 };
      }
      return { indentWidth: parsed.indent.width, indentRaw: parsed.indent.raw, quoteDepth: depth };
    }
  }
  return null;
}
function relevelListText(params) {
  const { sourceContent, parse, formatIndentFn, targetIndentWidth, tabSize, byLead } = params;
  const lines = sourceContent.split("\n");
  const sourceBase = getSourceListBase(lines, parse, tabSize, byLead);
  if (!sourceBase) return sourceContent;
  const delta = targetIndentWidth - sourceBase.indentWidth;
  if (delta === 0) return sourceContent;
  return lines.map((line) => {
    if (line.trim().length === 0) return line;
    const parsed = parse(line);
    if (sourceBase.quoteDepth === 0 && parsed.quote.depth > 0) {
      const prefix = parsed.quote.prefix;
      const leadRaw = prefix.slice(0, prefix.length - prefix.trimStart().length);
      const leadWidth = indentWidth(leadRaw, tabSize);
      if (leadWidth < sourceBase.indentWidth) return line;
      const newLead = formatIndentFn(sourceBase.indentRaw, Math.max(0, leadWidth + delta));
      return `${newLead}${line.slice(leadRaw.length)}`;
    }
    if (!isListLine(parsed) && parsed.indent.width < sourceBase.indentWidth) return line;
    const newIndent = formatIndentFn(sourceBase.indentRaw, Math.max(0, parsed.indent.width + delta));
    return `${parsed.quote.prefix}${newIndent}${line.slice(parsed.quote.prefix.length + parsed.indent.raw.length)}`;
  }).join("\n");
}
function asListItems(text, linePrefix, tabSize) {
  const lines = text.split("\n").map((line) => itemText(line, tabSize)).filter((body) => body.trim().length > 0).map((body) => ({ indentRaw: "", body }));
  return formatBlockContent(lines, { template: "${content}", linePrefix });
}
function insertTextForMove(params) {
  var _a;
  const { blocks, sourceContent, starts, position, asItems, tabSize, indentUnit } = params;
  const parse = (line) => parseLine(line, tabSize);
  const targetIndentWidth = dropIndentWidth(position, { tabSize, indentUnit });
  const relevel = (text, width, byLead) => relevelListText({
    sourceContent: text,
    parse,
    formatIndentFn: (sample, w) => formatIndent(w, tabSize, sample),
    targetIndentWidth: width,
    tabSize,
    byLead
  });
  if (asItems) return relevel(asListItems(sourceContent, asItems, tabSize), targetIndentWidth, false);
  const parent = ((_a = position.parent) == null ? void 0 : _a.type) === "list-item" ? position.parent : null;
  const depth = (line) => parseLine(line, tabSize).quote.depth;
  const parentDepth = parent ? depth(position.doc.line(parent.lines.startLine).text) : 0;
  const outer = (line) => {
    var _a2;
    return ((_a2 = parseLine(line, tabSize).quote.prefix.match(/\s*> ?/g)) != null ? _a2 : []).slice(0, parentDepth).join("");
  };
  const nest = (text) => {
    const first = text.split("\n", 1)[0];
    if (depth(first) < parentDepth) return text;
    const own = first.slice(outer(first).length);
    const indent = formatIndent(
      targetIndentWidth - indentWidth(own.slice(0, own.length - own.trimStart().length), tabSize),
      tabSize
    );
    return text.split("\n").map((line) => {
      if (line.trim().length === 0 || depth(line) < parentDepth) return line;
      const prefix = outer(line);
      return prefix + indent + line.slice(prefix.length);
    }).join("\n");
  };
  const land = (block, text) => {
    if (block.type !== "list-item") return nest(text);
    if (parent && depth(text.split("\n", 1)[0]) === parentDepth) return relevel(text, targetIndentWidth, false);
    return nest(relevel(relevel(text, 0, true), 0, false));
  };
  const ends = [...starts.slice(1), sourceContent.length];
  return blocks.map((block, i) => land(block, sourceContent.slice(starts[i], ends[i]))).join("");
}
function reject(reason) {
  return { type: "reject", reason };
}
function isReject(value) {
  return typeof value === "object" && value !== null && value.type === "reject";
}
function normalizeLineRange(docLines, startLine, endLine) {
  if (docLines <= 0) {
    return { startLine: 1, endLine: 1 };
  }
  const safeStart = Math.max(1, Math.min(docLines, Math.min(startLine, endLine)));
  const safeEnd = Math.max(1, Math.min(docLines, Math.max(startLine, endLine)));
  return { startLine: safeStart, endLine: safeEnd };
}
function mergeLineRanges(docLines, ranges) {
  const normalized = ranges.map((range) => normalizeLineRange(docLines, range.startLine, range.endLine)).sort((a, b) => a.startLine - b.startLine || a.endLine - b.endLine);
  const merged = [];
  for (const range of normalized) {
    const last = merged[merged.length - 1];
    if (!last || range.startLine > last.endLine + 1) {
      merged.push({ ...range });
      continue;
    }
    if (range.endLine > last.endLine) {
      last.endLine = range.endLine;
    }
  }
  return merged;
}
function isLineNumberInRanges(line, ranges) {
  for (const range of ranges) {
    if (line >= range.startLine && line <= range.endLine) return true;
  }
  return false;
}
function selfDrop(params) {
  var _a, _b, _c;
  const { doc, blocks, segments, targetLineNumber, lineMap, position, tabSize, indentUnit } = params;
  const parse = params.parseLineWithQuote;
  const sourceBlock = blocks[0];
  if (!sourceBlock) {
    return { inSelfRange: false, allowInPlaceIndentChange: false, rejectReason: "self_range_blocked" };
  }
  const effectiveSourceRange = {
    startLine: segments[0].startLine,
    endLine: segments[segments.length - 1].endLine
  };
  const seamAfterSelf = canonicalSeam(doc, effectiveSourceRange.endLine + 1, { lineMap });
  const inSelectedRange = isLineNumberInRanges(targetLineNumber, segments);
  const inSelfRange = inSelectedRange || targetLineNumber === seamAfterSelf;
  if (!inSelfRange) {
    return { inSelfRange: false, allowInPlaceIndentChange: false };
  }
  if (!position) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const targetIndentWidth = dropIndentWidth(position, { tabSize, indentUnit });
  const hasListIntent = ((_a = position.parent) == null ? void 0 : _a.type) === "list-item" || sourceBlock.type === "list-item";
  if (!hasListIntent) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  if (!blocks.every(
    (block) => block.type === "list-item"
    /* ListItem */
  )) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const sourceLineNumber = effectiveSourceRange.startLine;
  const sourceLineMeta = getLineMetaAt(lineMap, sourceLineNumber);
  if (sourceLineMeta && !sourceLineMeta.isList) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const sourceParsed = parse(doc.line(sourceLineNumber).text);
  if (!isListLine(sourceParsed)) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const sourceIndent = sourceParsed.indent.width;
  const isAfterSelf = targetLineNumber === seamAfterSelf;
  const isSameLine = targetLineNumber === effectiveSourceRange.startLine;
  if (isSameLine && segments.length === 1 && targetIndentWidth > sourceIndent && ((_b = getLineMetaAt(lineMap, sourceLineNumber - 1)) == null ? void 0 : _b.isEmpty)) {
    return { inSelfRange: false, allowInPlaceIndentChange: false };
  }
  if (isAfterSelf && position.parent && isLineNumberInRanges(position.parent.lines.startLine, segments) && targetIndentWidth > sourceIndent) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_embedding",
      targetIndentWidth
    };
  }
  const allowInPlaceIndentChange = isAfterSelf && targetIndentWidth !== sourceIndent || isSameLine && targetIndentWidth !== sourceIndent || !isAfterSelf && targetIndentWidth < sourceIndent;
  const parentMeta = ((_c = position.parent) == null ? void 0 : _c.type) === "list-item" ? getLineMetaAt(lineMap, position.parent.lines.startLine) : null;
  const nests = !parentMeta || segments.length === 1 || segments.every((s) => nestsInPlace(doc, lineMap, parse, s, targetIndentWidth, parentMeta.quoteDepth, tabSize));
  if (!allowInPlaceIndentChange || !nests) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked",
      targetIndentWidth
    };
  }
  return {
    inSelfRange: true,
    allowInPlaceIndentChange: true,
    targetIndentWidth
  };
}
function nestsInPlace(doc, lineMap, parse, segment, width, depth, tabSize) {
  const above = lineMap.prevNonEmpty[segment.startLine - 1];
  if (above === 0 || depth > 0 && above !== segment.startLine - 1) return false;
  const content = (line) => {
    const parsed = parse(doc.line(line).text);
    let column = parsed.indent.width;
    for (const ch of listMarkerText(parsed).replace(/\[[ xX]\]\s+$/, "")) {
      column += ch === "	" ? tabSize - column % tabSize : 1;
    }
    return column;
  };
  let item = lineMap.lineMeta[above].isList ? above : lineMap.prevListLine[above];
  while (item > 0 && (lineMap.listSubtreeEndLine[item] < above || lineMap.lineMeta[item].quoteDepth !== depth || content(item) > width)) {
    item = lineMap.listParentLine[item];
  }
  return item > 0 && width < content(item) + 4;
}
function blockKey(block) {
  return `${block.lines.startLine}:${block.lines.endLine}`;
}
function selectOne(block) {
  return { blocks: [block] };
}
function selectBlocks(blocks) {
  const sorted = [...blocks].sort(
    (a, b) => a.lines.startLine - b.lines.startLine || a.lines.endLine - b.lines.endLine
  );
  return { blocks: sorted };
}
function addBlocks(selection, blocks) {
  const map = new Map(selection.blocks.map((b) => [blockKey(b), b]));
  for (const block of blocks) {
    map.set(blockKey(block), block);
  }
  return selectBlocks([...map.values()]);
}
function removeBlocks(selection, blocks) {
  const remove = new Set(blocks.map(blockKey));
  return selectBlocks(selection.blocks.filter((b) => !remove.has(blockKey(b))));
}
function hasBlock(selection, block) {
  const key = blockKey(block);
  return selection.blocks.some((b) => blockKey(b) === key);
}
function selectionLineRanges(docLines, selection) {
  return mergeLineRanges(
    docLines,
    selection.blocks.map((block) => block.lines)
  );
}
function selectionSegments(selection, options) {
  const unique = [...new Map(selection.blocks.map((block) => [blockKey(block), block])).values()];
  const { blocks } = selectBlocks(
    unique.filter(
      (block) => !unique.some(
        (other) => other !== block && other.lines.startLine <= block.lines.startLine && other.lines.endLine >= block.lines.endLine
      )
    )
  );
  const segments = [];
  for (const block of blocks) {
    const last = segments[segments.length - 1];
    if (last && (block.lines.startLine <= last.endLine || options.lineMap.nextNonEmpty[last.endLine + 1] === block.lines.startLine)) {
      last.endLine = Math.max(last.endLine, block.lines.endLine);
      continue;
    }
    segments.push({ ...block.lines });
  }
  return { blocks, segments };
}
function renumberList(doc, parse, line) {
  if (line < 1 || line > doc.lines) return [];
  const at = (n2) => {
    const p = parse(doc.line(n2).text);
    if (!isListLine(p) || listMarkerType(p) !== "ordered") return null;
    return { indent: p.indent.width, quote: p.quote.depth, p };
  };
  let seed = at(line);
  if (!seed && line > 1) seed = at(line - 1);
  if (!seed && line < doc.lines) seed = at(line + 1);
  if (!seed) return [];
  let start = line;
  while (start > 1) {
    const prev = at(start - 1);
    if (!prev || prev.indent !== seed.indent || prev.quote !== seed.quote) break;
    start -= 1;
  }
  let end = line;
  while (end < doc.lines) {
    const next = at(end + 1);
    if (!next || next.indent !== seed.indent || next.quote !== seed.quote) break;
    end += 1;
  }
  const changes = [];
  let n = 1;
  for (let i = start; i <= end; i++) {
    const row = at(i);
    if (!row) continue;
    const lineObj = doc.line(i);
    const marker = listMarkerText(row.p);
    const from = lineObj.from + row.p.quote.prefix.length + row.p.indent.raw.length;
    const to = from + marker.length;
    const insert = `${n}. `;
    if (marker !== insert) {
      changes.push({ from, to, insert });
    }
    n += 1;
  }
  return changes;
}
function renumberRunsNear(doc, parse, anchors) {
  const changes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const anchor of anchors) {
    for (const c of renumberList(doc, parse, anchor)) {
      const key = `${c.from}:${c.to}:${c.insert}`;
      if (seen.has(key)) continue;
      seen.add(key);
      changes.push(c);
    }
  }
  return changes;
}
function buildPosMapper(changes, originalLength) {
  const sorted = [...changes].sort((a, b) => a.from - b.from);
  const segments = [];
  let m = 0;
  let o = 0;
  for (const c of sorted) {
    if (c.from > o) {
      segments.push({ mStart: m, oStart: o, len: c.from - o, insert: false });
      m += c.from - o;
    }
    if (c.insert.length > 0) {
      segments.push({ mStart: m, oStart: c.from, len: c.insert.length, insert: true });
      m += c.insert.length;
    }
    o = c.to;
  }
  if (o < originalLength) {
    const len = originalLength - o;
    segments.push({ mStart: m, oStart: o, len, insert: false });
    m += len;
  }
  const deleted = sorted.filter((c) => c.to > c.from);
  const findSegment = (mPos) => {
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (mPos >= s.mStart && mPos < s.mStart + s.len) return i;
    }
    return -1;
  };
  return {
    forward: (pos) => {
      for (const c of deleted) {
        if (pos >= c.from && pos < c.to) return null;
      }
      for (const s of segments) {
        if (s.insert) continue;
        if (pos >= s.oStart && pos < s.oStart + s.len) return s.mStart + (pos - s.oStart);
      }
      return m;
    },
    backward: (pos) => {
      const i = findSegment(pos);
      if (i >= 0) {
        const s = segments[i];
        return s.insert ? "insert" : s.oStart + (pos - s.mStart);
      }
      const last = segments[segments.length - 1];
      return last ? last.insert ? "insert" : last.oStart + last.len : pos;
    }
  };
}
function stringDoc(text) {
  const parts = text.length === 0 ? [""] : text.split("\n");
  const starts = [0];
  for (let i = 0; i < parts.length - 1; i++) {
    starts.push(starts[i] + parts[i].length + 1);
  }
  const lineCount = parts.length;
  const line = (n) => {
    if (n < 1 || n > lineCount) {
      throw new Error(`stringDoc.line: ${n} not in 1..${lineCount}`);
    }
    const from = starts[n - 1];
    const to = n < lineCount ? starts[n] - 1 : text.length;
    return { text: text.slice(from, to), from, to };
  };
  return {
    lines: lineCount,
    length: text.length,
    line,
    lineAt: (pos) => {
      const p = Math.max(0, Math.min(text.length, pos));
      for (let i = lineCount; i >= 1; i--) {
        if (starts[i - 1] <= p) return { number: i };
      }
      return { number: 1 };
    },
    sliceString: (from, to) => text.slice(from, to)
  };
}
function captureMoveSource(doc, selection, options) {
  const { blocks, segments } = selectionSegments(selection, options);
  if (segments.length === 0) return null;
  const text = (from, to) => doc.sliceString(doc.line(from).from, doc.line(to).to);
  let content = text(segments[0].startLine, segments[0].endLine);
  const offsets = [0];
  for (let i = 1; i < segments.length; i++) {
    const upper = segments[i - 1].endLine;
    const lower = segments[i].startLine;
    const blankAbove = options.lineMap.nextNonEmpty[upper + 1] - upper - 1;
    const blankBelow = lower - options.lineMap.prevNonEmpty[lower - 1] - 1;
    const removed = { startLine: upper + 1 + blankAbove, endLine: lower - 1 - blankBelow };
    const kept = collapsedBlankLines(
      doc,
      {
        upper: facingAt(doc, upper, options),
        lower: facingAt(doc, lower, options),
        blankAbove,
        blankBelow,
        removed
      },
      options
    );
    content += `
${"\n".repeat(kept)}`;
    offsets.push(content.length);
    content += text(segments[i].startLine, segments[i].endLine);
  }
  const starts = blocks.map((block) => {
    const at = segments.findIndex((s) => block.lines.startLine <= s.endLine);
    return offsets[at] + doc.line(block.lines.startLine).from - doc.line(segments[at].startLine).from;
  });
  const firstLine = segments[0].startLine;
  const lastLine = segments[segments.length - 1].endLine;
  const standalone = (line, block) => {
    if (block.type !== "paragraph" && block.type !== "blockquote") {
      return isStandalone(doc, block, options);
    }
    const run = runLines(doc, line, options);
    return segments.some((s) => s.startLine <= run.startLine && run.endLine <= s.endLine);
  };
  const end = (line, block) => {
    const facing = detectBlock(doc, line, options);
    if (!facing) throw new Error(`md-dragger: no block at payload line ${line}`);
    return {
      type: facing.type,
      run: runKind(doc, line, options),
      standalone: standalone(line, block),
      selected: block.type
    };
  };
  return {
    blocks,
    segments,
    content,
    starts,
    first: end(firstLine, blocks[0]),
    last: end(lastLine, blocks[blocks.length - 1])
  };
}
function moveTx(params) {
  const { sourceDoc, plan } = params;
  const targetDoc = plan.position.doc;
  const { tabSize } = plan;
  const parse = (text) => parseLine(text, tabSize);
  if (plan.allowIndent) {
    const relevelled = relevelInPlace(
      sourceDoc,
      plan.captured,
      (blocks, text, starts) => project(plan, blocks, text, starts)
    );
    const edit = compileDocEdit(sourceDoc, relevelled, parse);
    const block = plan.captured.blocks[0];
    if (plan.captured.blocks.length === 1 && block.type === "list-item") {
      edit.moved = { sourceDoc, sourceRanges: [block.lines], targetStartLine: block.lines.startLine };
    }
    return [edit];
  }
  const step = moveInsertion(sourceDoc, plan);
  if (isReject(step)) return step;
  const { insertion, removals } = step;
  if (plan.mode === "copy" || sourceDoc !== targetDoc) {
    const inserted = compileMoveDestination(targetDoc, [insertion], parse, sourceDoc, plan, insertion);
    return plan.mode === "copy" ? [inserted] : [inserted, compileDocEdit(sourceDoc, removals, parse)];
  }
  return [compileMoveDestination(sourceDoc, [insertion, ...removals], parse, sourceDoc, plan, insertion)];
}
function compileMoveDestination(doc, geometry, parse, sourceDoc, plan, insertion) {
  const edit = compileDocEdit(doc, geometry, parse);
  const block = plan.captured.blocks[0];
  if (plan.mode !== "move" || plan.captured.blocks.length !== 1 || block.type !== "list-item") return edit;
  const offset = insertion.from + geometry.reduce(
    (delta, change) => change.from < insertion.from ? delta + change.insert.length - (change.to - change.from) : delta,
    0
  );
  const firstContent = insertion.insert.search(/[^\n]/);
  if (firstContent < 0) return edit;
  const updated = stringDoc(applyChanges(doc, geometry));
  const targetStartLine = updated.lineAt(offset + firstContent).number;
  return { ...edit, moved: { sourceDoc, sourceRanges: [block.lines], targetStartLine } };
}
function moveInsertion(sourceDoc, plan) {
  const targetDoc = plan.position.doc;
  const { tabSize } = plan;
  const text = project(plan, plan.captured.blocks, plan.captured.content, plan.captured.starts);
  if (!text.length) return reject("no_insert_text");
  const item = {
    type: "list-item",
    run: "list",
    standalone: false,
    selected: "list-item"
    /* ListItem */
  };
  const payload = plan.asItems ? { text, first: item, last: item } : { text, first: plan.captured.first, last: plan.captured.last };
  const sourceLineMap = getLineMap(sourceDoc, { tabSize });
  const removals = plan.captured.segments.map(
    (segment) => removeSegment(sourceDoc, segment, {
      lineMap: sourceLineMap,
      tabSize,
      renumbers: true,
      blocks: plan.captured.blocks
    })
  );
  if (plan.mode === "copy" || sourceDoc !== targetDoc) {
    const targetLineMap = getLineMap(targetDoc, { tabSize });
    const first = plan.captured.segments[0].startLine;
    const insertion2 = insertIntoGap(targetDoc, plan.gap, payload, {
      lineMap: targetLineMap,
      tabSize,
      parent: plan.position.parent,
      standalone: (block) => isStandalone(targetDoc, block, { lineMap: targetLineMap }),
      fromQuote: (line) => {
        if (sourceDoc !== targetDoc) return false;
        const run = quoteRunAt(targetLineMap, line);
        return run.startLine <= first && first <= run.endLine;
      },
      zone: plan.position.zone,
      line: plan.position.line
    });
    return { insertion: insertion2, removals };
  }
  const insertion = insertAfterRemoval(sourceDoc, plan, payload, removals);
  if (isReject(insertion)) return insertion;
  return { insertion, removals };
}
function project(plan, blocks, sourceContent, starts) {
  return insertTextForMove({
    blocks,
    sourceContent,
    starts,
    position: plan.position,
    asItems: plan.asItems,
    tabSize: plan.tabSize,
    indentUnit: plan.indentUnit
  });
}
function relevelInPlace(doc, { blocks, segments }, project22) {
  return segments.map((s) => {
    const from = doc.line(s.startLine).from;
    const to = doc.line(s.endLine).to;
    const own = blocks.filter(
      (block) => block.lines.startLine >= s.startLine && block.lines.startLine <= s.endLine
    );
    const starts = own.map((block) => doc.line(block.lines.startLine).from - from);
    return { from, to, insert: project22(own, doc.sliceString(from, to), starts) };
  });
}
var removedDocs = /* @__PURE__ */ new WeakMap();
function insertAfterRemoval(doc, plan, payload, removals) {
  const { tabSize } = plan;
  const deletions = [...removals].sort((a, b) => a.from - b.from);
  const key = deletions.map((d) => `${d.from}:${d.to}`).join(",");
  let memo = removedDocs.get(doc);
  if ((memo == null ? void 0 : memo.key) !== key) {
    const fresh = stringDoc(applyChanges(doc, deletions));
    inheritFrontmatterEnd(fresh, doc);
    memo = { key, removed: fresh };
    removedDocs.set(doc, memo);
  }
  const { removed } = memo;
  const lineMap = getLineMap(removed, { tabSize });
  const lineAfterRemoval = (line2) => removed.lineAt(offsetAfterRemoval(deletions, doc.line(line2).from)).number;
  const docLineMap = getLineMap(doc, { tabSize });
  const segment = plan.captured.segments.find((s) => plan.gap.seam >= s.startLine && plan.gap.seam <= s.endLine);
  const below = !plan.gap.below ? 0 : !segment ? plan.gap.seam : docLineMap.nextNonEmpty[segment.endLine + 1];
  const at = gapAt(removed, below > 0 ? lineAfterRemoval(below) : removed.lines + 1, { lineMap, tabSize });
  if (at.type !== "gap") return reject(at.reason);
  const parent = plan.position.parent && blockAt(removed, lineAfterRemoval(plan.position.parent.lines.startLine), { tabSize });
  const originalLine = (line2) => doc.lineAt(offsetBeforeRemoval(deletions, removed.line(line2).from)).number;
  const standalone = (block) => isStandalone(doc, blockAt(doc, originalLine(block.lines.startLine), { tabSize }), { lineMap: docLineMap });
  const fromQuote = (line2) => {
    const run = quoteRunAt(docLineMap, originalLine(line2));
    const first = plan.captured.segments[0].startLine;
    return run.startLine <= first && first <= run.endLine;
  };
  const dropLine = (line2) => {
    const from = doc.line(line2).from;
    const cut = deletions.find((d) => d.from < from && from < d.to);
    return removed.lineAt(offsetAfterRemoval(deletions, cut ? cut.from : from)).number;
  };
  const line = plan.position.line > doc.lines ? removed.lines + 1 : dropLine(plan.position.line);
  const insertion = insertIntoGap(removed, at.gap, payload, {
    lineMap,
    tabSize,
    parent,
    standalone,
    fromQuote,
    zone: plan.position.zone,
    line
  });
  const pos = offsetBeforeRemoval(deletions, insertion.from);
  return { from: pos, to: pos, insert: insertion.insert };
}
function offsetBeforeRemoval(deletions, pos) {
  let original = pos;
  for (const d of deletions) {
    if (d.from > original) break;
    original += d.to - d.from;
  }
  return original;
}
function offsetAfterRemoval(deletions, pos) {
  let removedBefore = 0;
  for (const d of deletions) {
    if (pos > d.from && pos < d.to) throw new Error(`md-dragger: offset ${pos} lies inside a moved range`);
    if (d.to <= pos) removedBefore += d.to - d.from;
  }
  return pos - removedBefore;
}
function compileDocEdit(doc, geometry, parse) {
  if (geometry.length === 0) {
    return { doc, changes: [] };
  }
  const changes = sortChanges(geometry);
  const edited = stringDoc(applyChanges(doc, changes));
  const anchors = renumberAnchors(doc, changes, edited, parse);
  const renumber = renumberRunsNear(edited, parse, anchors);
  if (renumber.length === 0) {
    return { doc, changes };
  }
  return { doc, changes: composeOnOriginal(doc, changes, renumber) };
}
function renumberAnchors(doc, geometry, edited, parse) {
  const sorted = [...geometry].sort((a, b) => a.from - b.from);
  const mapper = buildPosMapper(sorted, doc.length);
  const anchors = /* @__PURE__ */ new Set();
  const addRow = (mPos) => {
    const p = Math.max(0, Math.min(edited.length, mPos));
    anchors.add(edited.lineAt(p).number);
  };
  for (const c of sorted) {
    if (c.insert.length > 0) {
      const start = c.from + editedDeltaBefore(sorted, c.from) + leadingNewlines(c.insert);
      const end = c.from + editedDeltaBefore(sorted, c.from) + c.insert.length - trailingNewlines(c.insert);
      const first = firstContentLine(c.insert);
      const last = lastContentLine(c.insert);
      if (start > 0 && continuesOrderedRun(parse(first), parse(lineTextAt(edited, start - 1)))) {
        addRow(start - 1);
      }
      if (end < edited.length && continuesOrderedRun(parse(last), parse(lineTextAt(edited, end + 1)))) {
        addRow(end + 1);
      }
      const rows = edited.lineAt(Math.min(end + 1, edited.length)).number;
      for (let row = edited.lineAt(start).number; row <= rows; row++) {
        if (startsListUnderList(edited, row - 1, parse(edited.line(row).text), parse)) anchors.add(row);
      }
    }
    if (c.to > c.from) {
      const end = c.to < doc.length ? mapper.forward(c.to) : null;
      const keepsTerminator = doc.line(doc.lineAt(c.to).number).from < c.to;
      const after = end !== null && keepsTerminator ? end + 1 : end;
      const blank = (line) => line < 1 || doc.line(line).text.trim().length === 0;
      if (c.from > 0) {
        const before = mapper.forward(c.from - 1);
        if (before !== null) {
          const r1 = parse(lineTextAt(edited, before));
          const lastDeleted = parse(lineTextAt(doc, c.to - 1));
          const tightAbove = !blank(doc.lineAt(c.from - 1).number + 1);
          if (tightAbove && continuesOrderedRun(r1, lastDeleted)) addRow(before);
          if (after !== null && continuesOrderedRun(r1, parse(lineTextAt(edited, after)))) addRow(before);
        }
      }
      if (after !== null) {
        const r2 = parse(lineTextAt(edited, after));
        const first = doc.lineAt(c.from).number;
        const firstDeleted = parse(doc.line(first).text);
        let above = first - 1;
        while (above > 0 && blank(above)) above--;
        const head = above === 0 || !continuesOrderedRun(parse(doc.line(above).text), firstDeleted);
        const tightBelow = !blank(doc.lineAt(c.to - 1).number);
        if ((tightBelow || head) && continuesOrderedRun(firstDeleted, r2)) addRow(after);
        if (keepsTerminator && c.insert.length === 0) {
          let level = doc.lineAt(c.to - 1).number;
          while (level > first && (blank(level) || parse(doc.line(level).text).indent.width > r2.indent.width)) {
            level--;
          }
          if (continuesOrderedRun(parse(doc.line(level).text), r2)) addRow(after);
        }
        const row = edited.lineAt(after).number;
        if (startsListUnderList(edited, row - 1, parse(edited.line(row).text), parse)) addRow(after);
      }
    }
  }
  return [...anchors];
}
function lineTextAt(doc, pos) {
  return doc.line(doc.lineAt(pos).number).text;
}
function composeOnOriginal(doc, geometry, renumber) {
  const sorted = [...geometry].sort((a, b) => a.from - b.from);
  const mapper = buildPosMapper(sorted, doc.length);
  const writes = sorted.filter((c) => c.insert.length > 0).map((c) => ({
    from: c.from,
    to: c.to,
    pure: c.from === c.to,
    start: c.from + editedDeltaBefore(sorted, c.from),
    insert: c.insert
  }));
  const mapped = [];
  for (const r of [...renumber].sort((a, b) => b.from - a.from)) {
    const write = writes.find((w) => r.from >= w.start && r.to <= w.start + w.insert.length);
    if (write) {
      write.insert = write.insert.slice(0, r.from - write.start) + r.insert + write.insert.slice(r.to - write.start);
      continue;
    }
    const from = mapper.backward(r.from);
    const to = mapper.backward(r.to);
    if (typeof from === "number" && typeof to === "number") {
      const seam = writes.find((w) => w.pure && w.from === from);
      if (seam) {
        seam.insert += r.insert;
        seam.to = to;
      } else {
        mapped.push({ from, to, insert: r.insert });
      }
    }
  }
  const deletions = sorted.filter((c) => c.insert.length === 0);
  return sortChanges([...writes.map(({ from, to, insert }) => ({ from, to, insert })), ...deletions, ...mapped]);
}
function editedDeltaBefore(sorted, from) {
  let delta = 0;
  for (const c of sorted) {
    if (c.from >= from) break;
    delta += c.insert.length - (c.to - c.from);
  }
  return delta;
}
function leadingNewlines(text) {
  return text.length - text.replace(/^\n+/, "").length;
}
function trailingNewlines(text) {
  return text.length - text.replace(/\n+$/, "").length;
}
function firstContentLine(text) {
  for (const line of text.split("\n")) {
    if (line.trim().length > 0) return line;
  }
  return "";
}
function lastContentLine(text) {
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].trim().length > 0) return lines[i];
  }
  return "";
}
function applyChanges(doc, changes) {
  let out = "";
  let pos = 0;
  for (const c of [...changes].sort((a, b) => a.from - b.from)) {
    out += doc.sliceString(pos, c.from) + c.insert;
    pos = c.to;
  }
  return out + doc.sliceString(pos, doc.length);
}
function sortChanges(changes) {
  const key = (c) => `${c.from}:${c.to}:${c.insert}`;
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const c of [...changes].sort((a, b) => b.from - a.from || b.to - a.to)) {
    const k = key(c);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}
function planMove(input) {
  var _a, _b, _c;
  const { sourceDoc, tabSize } = input;
  const targetDoc = input.position.doc;
  const sourceLineMap = getLineMap(sourceDoc, { tabSize });
  const captured = (_a = input.captured) != null ? _a : captureMoveSource(sourceDoc, input.selection, { lineMap: sourceLineMap, tabSize });
  if (!captured) return { type: "reject", reason: "empty_selection" };
  if (captured.blocks.some((block) => isNestedBlock(sourceDoc, block, { lineMap: sourceLineMap, tabSize }))) {
    return { type: "reject", reason: "nested_block" };
  }
  const lineMap = getLineMap(targetDoc, { tabSize });
  const at = gapAt(targetDoc, input.position.line, { lineMap, tabSize });
  if (at.type === "interior") return { type: "reject", reason: at.reason };
  const { gap } = at;
  const mode = (_b = input.mode) != null ? _b : "move";
  const moving = (line2) => mode === "move" && sourceDoc === targetDoc && captured.segments.some((s) => line2 >= s.startLine && line2 <= s.endLine);
  const zone = effectiveZone(targetDoc, gap, input.position, captured, { lineMap, tabSize, moving });
  const interior = gap.above !== null && gap.below !== null && gap.blankLines > 0;
  const line = interior ? input.position.line : gap.seam;
  const position = { doc: targetDoc, line, parent: input.position.parent, zone };
  const decision = canDropAt(captured, gap, { lineMap, tabSize, sourceDoc });
  if (!decision.allowDrop) return { type: "reject", reason: decision.rejectReason };
  const asItems = listConversion(captured, gap, position.parent, { lineMap, tabSize });
  const plan = {
    position,
    gap,
    captured,
    mode,
    asItems,
    allowIndent: false,
    tabSize,
    indentUnit: input.indentUnit
  };
  if (mode === "move" && sourceDoc === targetDoc) {
    const self = selfDrop({
      doc: targetDoc,
      blocks: captured.blocks,
      segments: captured.segments,
      targetLineNumber: gap.seam,
      parseLineWithQuote: (text) => parseLine(text, tabSize),
      lineMap,
      position,
      tabSize,
      indentUnit: input.indentUnit
    });
    plan.allowIndent = self.allowInPlaceIndentChange;
    if (self.inSelfRange && !self.allowInPlaceIndentChange && asItems === null) {
      const reason = (_c = self.rejectReason) != null ? _c : "self_range_blocked";
      const ownGap = gap.seam === captured.segments[0].startLine || gap.seam === canonicalSeam(targetDoc, captured.segments[captured.segments.length - 1].endLine + 1, { lineMap });
      if (zone === void 0 || reason !== "self_range_blocked" || !ownGap) return { type: "reject", reason };
      const edits = moveTx({ sourceDoc: targetDoc, plan });
      if (!Array.isArray(edits)) return edits;
      if (applyChanges(targetDoc, edits[0].changes) === targetDoc.sliceString(0, targetDoc.length)) {
        return { type: "reject", reason };
      }
    }
  }
  if (!plan.allowIndent && createsFrontmatter({ sourceDoc, sourceLineMap, targetDoc, gap, captured, mode })) {
    return { type: "reject", reason: "frontmatter_fence" };
  }
  if (plan.allowIndent) plan.position = { ...position, line: gap.seam };
  else if (gap.above && !gap.below) plan.position = { ...position, line: lineMap.prevNonEmpty[gap.seam - 1] + 1 };
  if (!interior || plan.allowIndent) return { type: "ok", value: plan };
  const step = moveInsertion(sourceDoc, plan);
  if (isReject(step)) return { type: "reject", reason: step.reason };
  const written = targetDoc.lineAt(step.insertion.from).number;
  plan.position = { ...position, line: Math.max(gap.seam - gap.blankLines, Math.min(gap.seam, written)) };
  return { type: "ok", value: plan };
}
function effectiveZone(doc, gap, { zone, parent }, captured, options) {
  const joins = (end, line, lower) => isLinePayloadEnd(end) && runKind(doc, line, options) === end.run && !calloutCovers(doc, line, line, options) && !/^(=+|-+)\s*$/.test(parseLine(lower, options.tabSize).body);
  if (zone === void 0 || !isLinePayloadEnd(captured.first) && !isLinePayloadEnd(captured.last)) return void 0;
  if (gap !== null && listConversion(captured, gap, parent, options) !== null) return void 0;
  const above = (gap == null ? void 0 : gap.above) ? options.lineMap.prevNonEmpty[gap.seam - 1] : 0;
  const below = (gap == null ? void 0 : gap.below) ? gap.seam : 0;
  const target = zone === "joinAbove" ? above : zone === "joinBelow" ? below : 0;
  if (target > 0 && options.moving(target)) return void 0;
  if (parent !== null) return "apart";
  const firstLine = captured.content.split("\n", 1)[0];
  if (zone === "joinAbove" && above > 0 && joins(captured.first, above, firstLine)) return "joinAbove";
  if (zone === "joinBelow" && below > 0 && joins(captured.last, below, doc.line(below).text)) return "joinBelow";
  return "apart";
}
function createsFrontmatter(params) {
  const { sourceDoc, sourceLineMap, targetDoc, gap, captured, mode } = params;
  const { segments } = captured;
  const payloadFirst = sourceDoc.line(segments[0].startLine).text;
  if (sourceDoc !== targetDoc || mode === "copy") {
    const startsTarget = gap.above === null && gap.below === null ? frontmatterEndLine(targetDoc) === 0 && YAML_FENCE_RE.test(payloadFirst) : startsWithFence(targetDoc, gap.above === null ? payloadFirst : targetDoc.line(1).text);
    if (startsTarget && countFences(targetDoc) + countFences(sourceDoc, segments) >= 2) {
      return true;
    }
    return mode === "move" && removalCreatesFrontmatter(sourceDoc, sourceLineMap, segments);
  }
  const aboveLine = gap.above ? sourceLineMap.prevNonEmpty[gap.seam - 1] : 0;
  const topEdge = gap.above === null || segments[0].startLine === 1 && aboveLine <= segments[0].endLine;
  const first = topEdge ? payloadFirst : firstLineAfterRemoval(sourceDoc, sourceLineMap, segments[0]);
  return startsWithFence(sourceDoc, first) && countFences(sourceDoc) >= 2;
}
function removalCreatesFrontmatter(doc, lineMap, segments) {
  if (!startsWithFence(doc, firstLineAfterRemoval(doc, lineMap, segments[0]))) return false;
  return countFences(doc) - countFences(doc, segments) >= 2;
}
function startsWithFence(doc, firstLine) {
  if (frontmatterEndLine(doc) > 0 || doc.line(1).text.trim().length === 0) return false;
  return firstLine !== null && YAML_FENCE_RE.test(firstLine);
}
function firstLineAfterRemoval(doc, lineMap, segment) {
  if (segment.startLine !== 1) return doc.line(1).text;
  const next = segment.endLine < doc.lines ? lineMap.nextNonEmpty[segment.endLine + 1] : 0;
  return next > 0 ? doc.line(next).text : null;
}
function countFences(doc, ranges = [{ startLine: 1, endLine: doc.lines }]) {
  let count = 0;
  for (const { startLine, endLine } of ranges) {
    for (let line = startLine; line <= endLine; line++) if (YAML_FENCE_RE.test(doc.line(line).text)) count++;
  }
  return count;
}
function locateDropPosition(input) {
  const { doc, hitLine, belowMid, tabSize } = input;
  const lineMap = getLineMap(doc, { tabSize });
  return locateAt(input, belowMid ? hitLine + 1 : hitLine, pointerZone(lineMap, hitLine, belowMid));
}
function pointerZone(lineMap, hitLine, belowMid) {
  if (hitLine < 1 || hitLine > lineMap.doc.lines || lineMap.lineMeta[hitLine].isEmpty) return "apart";
  return belowMid ? "joinAbove" : "joinBelow";
}
function locateAt(input, raw, zone) {
  var _a;
  const { doc, selection, tabSize } = input;
  const lineMap = getLineMap(doc, { tabSize });
  const sourceDoc = (_a = input.sourceDoc) != null ? _a : doc;
  const captured = captureMoveSource(sourceDoc, selection, { lineMap: getLineMap(sourceDoc, { tabSize }), tabSize });
  const seam = canonicalSeam(doc, raw, { lineMap });
  const at = gapAt(doc, seam, { lineMap, tabSize });
  const k = at.type === "gap" && at.gap.above && at.gap.below ? at.gap.blankLines : 0;
  const line = k >= 2 ? Math.max(seam - k, Math.min(seam, raw)) : seam;
  const moving = (other) => sourceDoc === doc && captured !== null && captured.segments.some((s) => other >= s.startLine && other <= s.endLine);
  const parent = dropParent(input, seam, lineMap, captured);
  const zoneFor = (payload) => effectiveZone(doc, at.type === "gap" ? at.gap : null, { zone, parent }, payload, { lineMap, tabSize, moving });
  return { doc, line, parent, zone: captured ? zoneFor(captured) : void 0 };
}
function dropParent(input, seam, lineMap, captured) {
  var _a, _b, _c;
  const { doc, selection, sourceIndentWidth, targetIndentWidth, tabSize, indentUnit } = input;
  if (indentUnit <= 0 || seam <= 1) return null;
  const want = Math.max(
    quantizeIndent(targetIndentWidth, indentUnit),
    quantizeIndent(sourceIndentWidth, indentUnit) - indentUnit
  );
  if (want <= 0) return null;
  const above = lineMap.prevNonEmpty[seam - 1];
  let parentLine = above > 0 ? listLineAtOrAbove(lineMap, above) : null;
  if (parentLine === null || lineMap.listSubtreeEndLine[parentLine] < above) return null;
  const desiredParentIndent = want - indentUnit;
  const sameDoc = input.sourceDoc === void 0 || input.sourceDoc === doc;
  const sourceLines = sameDoc ? selectionLineRanges(doc.lines, selection) : [];
  const sourceDoc = (_a = input.sourceDoc) != null ? _a : doc;
  const first = selection.blocks[0].lines.startLine;
  const { lineMeta } = lineMap;
  const inQuote = above === seam - 1 && lineMeta[above].quoteDepth > 0 && seam <= doc.lines && lineMeta[seam].quoteDepth > 0;
  const converts = !inQuote && captured !== null && convertsToItems(captured, tabSize);
  const depth = converts ? 0 : parseLine(sourceDoc.line(first).text, tabSize).quote.depth;
  if (depth > 0) {
    const run = quoteRunAt(lineMap, above);
    const items = captured == null ? void 0 : captured.blocks.every(
      (block) => block.type === "list-item"
      /* ListItem */
    );
    const lineDepth = (text) => parseLine(text, tabSize).quote.depth;
    const quoteEnds = captured !== null && (/\n[ \t]*\n[ \t]*>/.test(captured.content) || captured.starts.some(
      (at, i) => i > 0 && lineDepth(captured.content.slice(at).split("\n", 1)[0]) >= depth && captured.content.slice(0, at - 1).split("\n").some((line) => lineDepth(line) < depth)
    ));
    if (!items || !sameDoc || above !== seam - 1 || quoteEnds || first < run.startLine || first > run.endLine)
      return null;
  }
  while (parentLine > 0) {
    const meta = getLineMetaAt(lineMap, parentLine);
    if (!(meta == null ? void 0 : meta.isList)) {
      parentLine = 0;
      break;
    }
    if (meta.quoteDepth !== depth || sameDoc && isLineNumberInRanges(parentLine, sourceLines)) {
      parentLine = (_b = lineMap.listParentLine[parentLine]) != null ? _b : 0;
      continue;
    }
    if (meta.indentWidth > desiredParentIndent) {
      parentLine = (_c = lineMap.listParentLine[parentLine]) != null ? _c : 0;
      continue;
    }
    break;
  }
  return parentLine > 0 ? listItemAt(doc, parentLine, tabSize) : null;
}
function quantizeIndent(width, indentUnit) {
  if (!(width > 0) || !(indentUnit > 0)) return 0;
  return Math.max(0, Math.round(width / indentUnit) * indentUnit);
}
function listItemAt(doc, listHeadLine, tabSize) {
  const block = detectBlock(doc, listHeadLine, { tabSize });
  if (!block || block.type !== "list-item") return null;
  return block;
}
function seamRow(position) {
  const { doc, line, zone } = position;
  const blank = (n) => doc.line(n).text.trim().length === 0;
  let above = line - 1;
  while (above >= 1 && blank(above)) above--;
  if (zone === "joinAbove") return { row: above, edge: "below" };
  if (zone === "joinBelow") return { row: line, edge: "top" };
  let below = line;
  while (below <= doc.lines && blank(below)) below++;
  if (zone === "apart" && above >= 1 && below <= doc.lines && below - above === 2) {
    return { row: above + 1, edge: "center" };
  }
  if (line <= 1) return { row: 1, edge: "top" };
  if (line <= doc.lines && blank(line) && !blank(line - 1)) return { row: line, edge: "top" };
  return { row: Math.min(line - 1, doc.lines), edge: "below" };
}
function dropIndentWidth(position, options) {
  var _a, _b;
  if (((_a = position.parent) == null ? void 0 : _a.type) === "list-item") {
    const lineMap = getLineMap(position.doc, { tabSize: options.tabSize });
    const meta = getLineMetaAt(lineMap, position.parent.lines.startLine);
    const base = (_b = meta == null ? void 0 : meta.indentWidth) != null ? _b : 0;
    return base + options.indentUnit;
  }
  return 0;
}
function listLevel(lineText, tabSize, indentUnit) {
  var _a;
  if (!Number.isFinite(indentUnit) || indentUnit <= 0) {
    throw new RangeError("md-dragger: indentUnit must be finite and greater than zero");
  }
  const parsed = parseLine(lineText, tabSize);
  if (((_a = parsed.marker) == null ? void 0 : _a.kind) !== "list" || parsed.quote.prefix.length > 0) return 0;
  const level = Math.round(parsed.indent.width / indentUnit);
  if (!Number.isFinite(level)) throw new RangeError("md-dragger: list level must be finite");
  return level;
}
var NO_SNAP_REASONS = /* @__PURE__ */ new Set(["self_range_blocked", "self_embedding"]);
function snapDrop(input) {
  const { raw, sourceDoc, selection, sourceIndentWidth, targetIndentWidth, tabSize, indentUnit } = input;
  const doc = raw.doc;
  const captured = captureMoveSource(sourceDoc, selection, { lineMap: getLineMap(sourceDoc, { tabSize }), tabSize });
  if (!captured) return raw;
  const plan = (position) => planMove({ sourceDoc, selection, position, tabSize, indentUnit, captured });
  const rawPlan = plan(raw);
  if (rawPlan.type === "ok" || NO_SNAP_REASONS.has(rawPlan.reason)) return raw;
  const region = rejectedRegion(raw, captured, sourceDoc, tabSize);
  if (!region) return raw;
  const seam = canonicalSeam(doc, raw.line, { lineMap: getLineMap(doc, { tabSize }) });
  const edges = [region.startLine, region.endLine + 1].sort(
    (a, b) => Math.abs(a - seam) - Math.abs(b - seam) || b - a
  );
  for (const line of edges) {
    const position = locateAt(
      {
        doc,
        sourceDoc,
        selection,
        hitLine: line,
        belowMid: false,
        sourceIndentWidth,
        targetIndentWidth,
        tabSize,
        indentUnit
      },
      line,
      raw.zone && "apart"
    );
    const planned = plan(position);
    if (planned.type === "ok" || NO_SNAP_REASONS.has(planned.reason)) return position;
  }
  return raw;
}
function rejectedRegion(raw, payload, sourceDoc, tabSize) {
  const lineMap = getLineMap(raw.doc, { tabSize });
  const decide = (line) => {
    const at = gapAt(raw.doc, line, { lineMap, tabSize });
    if (at.type === "interior") {
      return at.reason !== "inside_frontmatter" && decide(at.region.startLine) || at.region;
    }
    const decision = canDropAt(payload, at.gap, { lineMap, tabSize, sourceDoc });
    return decision.allowDrop ? null : decision.region;
  };
  return decide(raw.line);
}
function contains(x, y, width, height) {
  return x >= 0 && y >= 0 && x <= width && y <= height;
}
function pointInViewport(origin, clientX, clientY, screenX, screenY, viewports) {
  if (origin && contains(clientX, clientY, origin.width, origin.height)) {
    return { viewport: origin, x: clientX, y: clientY };
  }
  for (const viewport of viewports) {
    if (origin && viewport.id === origin.id) continue;
    const x = screenX - viewport.left;
    const y = screenY - viewport.top;
    if (!contains(x, y, viewport.width, viewport.height)) continue;
    return { viewport, x, y };
  }
  if (!origin) return null;
  return { viewport: origin, x: clientX, y: clientY };
}
function selectionFromOutputs(outputs) {
  let selection = null;
  for (const output of outputs) {
    if (output.type === "selection_changed" || output.type === "drag_source_changed" || output.type === "drag_over") {
      selection = output.selection;
    } else if (output.type === "cancelled" || output.type === "terminal" || output.type === "dropped") {
      selection = null;
    }
  }
  return selection;
}
function dropSeamState(outputs, doc) {
  let position = null;
  let invalid = false;
  let mode;
  for (const output of outputs) {
    if (output.type === "drag_over") {
      const onView = output.drop.position && output.drop.position.doc === doc ? output.drop.position : null;
      position = onView;
      invalid = onView !== null && output.drop.rejectReason != null;
      mode = output.drop.mode;
    } else if (output.type === "dropped" || output.type === "cancelled" || output.type === "terminal") {
      position = null;
    }
  }
  return { position, invalid, mode };
}
function dragSelectionDoc(outputs) {
  let doc = null;
  for (const output of outputs) {
    if (output.type === "drag_source_changed") {
      doc = output.sourceDoc;
    } else if (output.type === "drag_over") {
      doc = output.sourceDoc;
    } else if (output.type === "cancelled" || output.type === "terminal" || output.type === "dropped") {
      doc = null;
    }
  }
  return doc;
}
function samePointer(a, b) {
  return a.id === b.id;
}
function isPromiseLike(value) {
  return value !== void 0 && typeof value.then === "function";
}
var DEFAULT_GESTURE_CONFIG = {
  dragArmMs: 0,
  multiSelectMs: 500,
  dragStartMoveThresholdPx: 4,
  dragCancelMoveThresholdPx: 12,
  multiSelectEnabled: false
};
function notifyModules(modules, hook, ctx, result) {
  var _a, _b, _c, _d;
  for (const module2 of modules) {
    if (hook === "onDragEnd") {
      (_a = module2.onDragEnd) == null ? void 0 : _a.call(module2, ctx, result);
      continue;
    }
    if (hook === "onDragStart") (_b = module2.onDragStart) == null ? void 0 : _b.call(module2, ctx);
    else if (hook === "onDragMove") (_c = module2.onDragMove) == null ? void 0 : _c.call(module2, ctx);
    else if (hook === "onCancel") (_d = module2.onCancel) == null ? void 0 : _d.call(module2, ctx);
  }
}
var DefaultUx = class {
  constructor(deps) {
    this.deps = deps;
    this.disposables = [];
    this.pressSession = null;
    this.destroyed = false;
    var _a;
    this.modules = (_a = deps.modules) != null ? _a : [];
  }
  mount() {
    const input = this.deps.input;
    this.disposables.push(input.onPress((e) => this.handlePress(e)));
    this.disposables.push(input.onMove((e) => this.handleMove(e)));
    this.disposables.push(input.onRelease((e) => this.handleRelease(e)));
    if (input.onCancel) {
      this.disposables.push(input.onCancel((e) => this.handleCancel(e.pointer, e.releaseCapture)));
    }
    if (input.onEscape) {
      this.disposables.push(input.onEscape(() => this.runtime().clearSelectionOrCancel("keyboard_escape")));
    }
  }
  destroy() {
    var _a, _b, _c;
    this.destroyed = true;
    this.clearTimers();
    (_b = (_a = this.pressSession) == null ? void 0 : _a.releaseCapture) == null ? void 0 : _b.call(_a);
    this.pressSession = null;
    for (const module2 of this.modules) (_c = module2.destroy) == null ? void 0 : _c.call(module2);
    for (const dispose of this.disposables) dispose();
    this.disposables.length = 0;
  }
  runtime() {
    return this.deps.runtime;
  }
  cfg() {
    return this.deps.gestureConfig();
  }
  handlePress(input) {
    var _a, _b, _c;
    if (input.button !== void 0 && input.button !== 0) return;
    if (this.runtime().isCommitPending()) return;
    const lineNumber = this.deps.sourceLineFromInput(input);
    if (lineNumber === null) {
      this.runtime().clearSelectionOrCancel();
      return;
    }
    const block = detectBlock(this.deps.getDoc(), lineNumber, { tabSize: this.deps.tabSize });
    if (!block) return;
    if (this.runtime().isGestureActive()) {
      this.cancelPress("session_interrupted", input.pointer.type);
    } else {
      this.clearPress();
    }
    const cfg = this.cfg();
    const sessionId = this.runtime().createSessionId();
    const suppliedSelection = (_c = (_b = (_a = this.deps).selectionFromInput) == null ? void 0 : _b.call(_a, input, block)) != null ? _c : null;
    const usesSuppliedSelection = suppliedSelection !== null && suppliedSelection.blocks.length > 0;
    const selection = usesSuppliedSelection ? suppliedSelection : selectOne(block);
    const existing = this.currentSelection();
    const inSelecting = !usesSuppliedSelection && cfg.multiSelectEnabled && this.runtime().state.type === "selecting";
    const selectedDragCandidate = inSelecting && existing !== null && hasBlock(existing, block);
    if (inSelecting) {
      const groupArmMs = Math.max(cfg.dragArmMs, cfg.multiSelectMs);
      if (selectedDragCandidate) {
        const timer = groupArmMs > 0 ? this.deps.scheduler.setTimer(
          () => this.markSelectedDragReady(sessionId, input.pointer),
          groupArmMs
        ) : null;
        this.pressSession = this.makeSession({
          sessionId,
          pointer: input.pointer,
          start: input.point,
          anchorBlock: block,
          selection: existing,
          baseSelection: existing,
          ready: false,
          selectedDragCandidate: true,
          selectedDragReady: groupArmMs <= 0,
          armTimer: timer,
          multiSelectTimer: null,
          releaseCapture: input.releaseCapture
        });
        return;
      }
      this.pressSession = this.makeSession({
        sessionId,
        pointer: input.pointer,
        start: input.point,
        anchorBlock: block,
        selection: existing != null ? existing : selection,
        baseSelection: existing != null ? existing : { blocks: [] },
        ready: false,
        selectedDragCandidate: false,
        selectedDragReady: false,
        armTimer: null,
        multiSelectTimer: null,
        releaseCapture: input.releaseCapture
      });
      this.startToggleSweep(this.pressSession);
      return;
    }
    this.runtime().beginHold(sessionId, selection, input.pointer.type);
    if (cfg.multiSelectEnabled && !usesSuppliedSelection) {
      const multiMs = Math.max(0, cfg.multiSelectMs);
      const armMs2 = Math.max(0, cfg.dragArmMs);
      const multiSelectTimer = multiMs > 0 ? this.deps.scheduler.setTimer(
        () => this.startRangeSweepIfCurrent(sessionId, input.pointer),
        multiMs
      ) : null;
      const armTimer2 = armMs2 > 0 ? this.deps.scheduler.setTimer(() => this.markReady(sessionId, input.pointer), armMs2) : null;
      this.pressSession = this.makeSession({
        sessionId,
        pointer: input.pointer,
        start: input.point,
        anchorBlock: block,
        selection,
        baseSelection: { blocks: [] },
        ready: armMs2 <= 0,
        selectedDragCandidate: false,
        selectedDragReady: false,
        armTimer: armTimer2,
        multiSelectTimer,
        releaseCapture: input.releaseCapture
      });
      if (armMs2 <= 0) this.runtime().markHoldReady(sessionId, input.pointer.type);
      if (multiMs <= 0) this.startRangeSweep(this.pressSession);
      return;
    }
    const armMs = Math.max(0, cfg.dragArmMs);
    const armTimer = armMs > 0 ? this.deps.scheduler.setTimer(() => this.markReady(sessionId, input.pointer), armMs) : null;
    this.pressSession = this.makeSession({
      sessionId,
      pointer: input.pointer,
      start: input.point,
      anchorBlock: block,
      selection,
      baseSelection: { blocks: [] },
      ready: armMs <= 0,
      selectedDragCandidate: false,
      selectedDragReady: false,
      armTimer,
      multiSelectTimer: null,
      releaseCapture: input.releaseCapture
    });
    if (armMs <= 0) this.markReady(sessionId, input.pointer);
  }
  handleMove(input) {
    var _a, _b;
    const session = this.pressSession;
    if (!session || !samePointer(session.pointer, input.pointer)) return;
    if (input.buttons === 0) {
      this.handleCancel(input.pointer);
      return;
    }
    if (this.runtime().isGestureActive()) {
      this.runtime().moveDrag(session.sessionId, input.point, input.pointer, input.pointer.type, input.modifiers);
      this.emitModule("onDragMove", session, input.point, input.pointer);
      return;
    }
    const distance = distanceBetween(session.start, input.point);
    const cfg = this.cfg();
    if (session.selectedDragReady) {
      if (distance < cfg.dragStartMoveThresholdPx) return;
      const state = this.runtime().state;
      if (state.type !== "selecting" || state.selection.selection.blocks.length === 0) return;
      (_a = input.claim) == null ? void 0 : _a.call(input);
      this.clearTimers();
      this.startDrag(session, state.selection.selection, input.point, input.pointer, input.modifiers);
      return;
    }
    if (session.selectedDragCandidate && !session.toggleSweep && !session.rangeActive) {
      if (distance < cfg.dragStartMoveThresholdPx) return;
      this.startToggleSweep(session);
    }
    if (session.toggleSweep) {
      this.updateToggleSelection(session, input.point);
      return;
    }
    if (session.rangeActive) {
      this.updateRangeSelection(session, input.point);
      return;
    }
    if (!session.ready) {
      if (distance > cfg.dragCancelMoveThresholdPx) {
        this.cancelPress("press_cancelled", input.pointer.type);
      }
      return;
    }
    if (distance < cfg.dragStartMoveThresholdPx) return;
    (_b = input.claim) == null ? void 0 : _b.call(input);
    this.clearTimers();
    if (this.runtime().state.type === "holding") {
      this.runtime().markHoldReady(session.sessionId, input.pointer.type);
    }
    this.startDrag(session, session.selection, input.point, input.pointer, input.modifiers);
  }
  handleRelease(input) {
    const session = this.pressSession;
    if (this.runtime().isGestureActive() && session && samePointer(session.pointer, input.pointer)) {
      const result = this.runtime().commitDrop(
        session.sessionId,
        input.point,
        input.pointer,
        input.pointer.type,
        input.modifiers
      );
      if (isPromiseLike(result)) {
        void result.then((resolved) => {
          if (this.destroyed) return;
          this.emitModule("onDragEnd", session, input.point, input.pointer, resolved);
        });
      } else {
        this.emitModule("onDragEnd", session, input.point, input.pointer, result != null ? result : { kind: "rejected" });
      }
      this.pressSession = null;
      return;
    }
    if (!(session && samePointer(session.pointer, input.pointer))) return;
    if (session.rangeActive || session.toggleSweep) {
      this.clearPress();
      return;
    }
    if (session.selectedDragCandidate && !session.selectedDragReady) {
      const next = removeBlocks(session.baseSelection, [session.anchorBlock]);
      if (next.blocks.length === 0) this.runtime().clearSelection();
      else this.runtime().setSelection(next);
      this.clearPress();
      return;
    }
    if (session.selectedDragCandidate) {
      this.clearPress();
      return;
    }
    this.cancelPress("press_cancelled", input.pointer.type);
  }
  handleCancel(pointer, releaseCapture) {
    const session = this.pressSession;
    releaseCapture == null ? void 0 : releaseCapture();
    if (this.runtime().isGestureActive()) {
      if (session) {
        this.emitModule("onCancel", session, session.start, pointer);
      }
      this.runtime().cancel("pointer_cancelled", pointer.type);
      this.pressSession = null;
    } else if (session && samePointer(session.pointer, pointer)) {
      this.cancelPress("pointer_cancelled", pointer.type);
    }
  }
  startDrag(session, selection, point, pointer, modifiers) {
    session.selection = selection;
    session.dragActive = true;
    this.runtime().beginDrag(
      session.sessionId,
      selection,
      point,
      pointer,
      pointer.type,
      session.releaseCapture,
      modifiers,
      session.start
    );
    session.releaseCapture = void 0;
    this.emitModule("onDragStart", session, point, pointer);
  }
  emitModule(hook, session, point, pointer, result) {
    if (this.modules.length === 0) return;
    const ctx = {
      selection: session.selection,
      point,
      pointer
    };
    notifyModules(this.modules, hook, ctx, result);
  }
  markReady(sessionId, pointer) {
    const session = this.pressSession;
    if (!session || session.sessionId !== sessionId || !samePointer(session.pointer, pointer)) return;
    session.ready = true;
    if (session.armTimer !== null) {
      this.deps.scheduler.clearTimer(session.armTimer);
      session.armTimer = null;
    }
    this.runtime().markHoldReady(sessionId, pointer.type);
  }
  markSelectedDragReady(sessionId, pointer) {
    const session = this.pressSession;
    if (!session || session.sessionId !== sessionId || !samePointer(session.pointer, pointer)) return;
    if (!session.selectedDragCandidate) return;
    if (session.armTimer !== null) {
      this.deps.scheduler.clearTimer(session.armTimer);
      session.armTimer = null;
    }
    session.selectedDragReady = true;
  }
  startRangeSweepIfCurrent(sessionId, pointer) {
    const session = this.pressSession;
    if (!session || session.sessionId !== sessionId || !samePointer(session.pointer, pointer)) return;
    this.startRangeSweep(session);
  }
  startRangeSweep(session) {
    if (session.rangeActive || session.toggleSweep) return;
    this.clearTimers();
    session.rangeActive = true;
    session.selectedDragReady = false;
    session.ready = false;
    if (this.runtime().state.type === "holding" || this.runtime().state.type === "ready_to_drag") {
      this.runtime().cancel("session_interrupted", session.pointer.type);
    }
    this.runtime().setSelection(selectOne(session.anchorBlock));
    session.selection = selectOne(session.anchorBlock);
    session.baseSelection = { blocks: [] };
  }
  startToggleSweep(session) {
    if (session.toggleSweep || session.rangeActive) return;
    this.clearTimers();
    session.toggleSweep = true;
    session.selectedDragCandidate = false;
    session.selectedDragReady = false;
    session.ready = false;
    this.applyToggleRange(session, session.anchorBlock);
  }
  updateToggleSelection(session, point) {
    const lineNumber = this.deps.lineFromPoint(point);
    if (lineNumber === null) return;
    const focus = detectBlock(this.deps.getDoc(), lineNumber, { tabSize: this.deps.tabSize });
    if (!focus) return;
    this.applyToggleRange(session, focus);
  }
  applyToggleRange(session, focus) {
    const range = blocksBetween(this.deps.getDoc(), this.deps.tabSize, session.anchorBlock, focus);
    const next = xorSelection(session.baseSelection, range);
    session.selection = next;
    if (next.blocks.length === 0) this.runtime().clearSelection();
    else this.runtime().setSelection(next);
  }
  updateRangeSelection(session, point) {
    const lineNumber = this.deps.lineFromPoint(point);
    if (lineNumber === null) return;
    const doc = this.deps.getDoc();
    const focus = detectBlock(doc, lineNumber, { tabSize: this.deps.tabSize });
    if (!focus) return;
    const blocks = blocksBetween(doc, this.deps.tabSize, session.anchorBlock, focus);
    const selection = selectBlocks(blocks);
    session.selection = selection;
    this.runtime().setSelection(selection);
  }
  currentSelection() {
    const state = this.runtime().state;
    if (state.type !== "selecting") return null;
    return state.selection.selection;
  }
  cancelPress(reason, pointerType) {
    const session = this.pressSession;
    if (session == null ? void 0 : session.dragActive) {
      this.emitModule("onCancel", session, session.start, session.pointer);
    }
    this.clearPress();
    this.runtime().cancel(reason, pointerType);
  }
  clearPress() {
    var _a, _b;
    if (!this.pressSession) return;
    this.clearTimers();
    (_b = (_a = this.pressSession).releaseCapture) == null ? void 0 : _b.call(_a);
    this.pressSession = null;
  }
  /** One press-session shape for every branch — only the differing fields
   * are passed; the shared defaults (no range/toggle sweep yet, not an
   * active drag) live here. */
  makeSession(params) {
    return {
      ...params,
      rangeActive: false,
      toggleSweep: false,
      dragActive: false
    };
  }
  clearTimers() {
    const session = this.pressSession;
    if (!session) return;
    if (session.armTimer !== null) {
      this.deps.scheduler.clearTimer(session.armTimer);
      session.armTimer = null;
    }
    if (session.multiSelectTimer !== null) {
      this.deps.scheduler.clearTimer(session.multiSelectTimer);
      session.multiSelectTimer = null;
    }
  }
};
function distanceBetween(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}
function blocksBetween(doc, tabSize, anchor, focus) {
  const start = Math.min(anchor.lines.startLine, focus.lines.startLine);
  const end = Math.max(anchor.lines.endLine, focus.lines.endLine);
  const blocks = [];
  let cursor = start;
  while (cursor <= end) {
    const block = detectBlock(doc, cursor, { tabSize });
    if (!block) {
      cursor += 1;
      continue;
    }
    blocks.push(block);
    cursor = block.lines.endLine + 1;
  }
  return blocks;
}
function xorSelection(base, range) {
  let next = base;
  for (const block of range) {
    next = hasBlock(next, block) ? removeBlocks(next, [block]) : addBlocks(next, [block]);
  }
  return next;
}
var IDLE_PIPELINE_STATE = { type: "idle" };
var DragPipeline = class {
  constructor(options = {}) {
    this.options = options;
    this.currentState = IDLE_PIPELINE_STATE;
  }
  get state() {
    return this.currentState;
  }
  enter(event) {
    var _a, _b;
    const previous = this.currentState;
    const transition = transitionPipelineState(previous, event);
    this.currentState = transition.state;
    const output = {
      outputs: this.decorateOutputs(previous, this.currentState, event, transition.outputs)
    };
    (_b = (_a = this.options).onChange) == null ? void 0 : _b.call(_a, output);
    return output;
  }
  clear() {
    return this.enter({ type: "destroy" });
  }
  decorateOutputs(previous, current, event, outputs) {
    const decorated = [...outputs];
    if (shouldClearSelectionVisual(previous, current) && !hasSelectionClearOutput(decorated)) {
      decorated.push({ type: "selection_changed", selection: null });
    }
    if (previous.type !== "dragging" && current.type === "dragging") {
      decorated.push({
        type: "drag_source_changed",
        selection: current.drag.selection,
        sourceDoc: current.drag.sourceDoc
      });
    }
    if (previous.type === "dragging" && current.type !== "dragging" && current.type !== "idle") {
      decorated.push({ type: "drag_source_changed", selection: null, sourceDoc: null });
    }
    if (previous.type !== "idle" && current.type === "idle") {
      decorated.push({ type: "drag_source_changed", selection: null, sourceDoc: null });
    }
    const terminalReason = resolveTerminalReason(previous, current, event);
    if (terminalReason) {
      decorated.push({ type: "terminal", reason: terminalReason });
    }
    return decorated;
  }
};
function shouldClearSelectionVisual(previous, current) {
  return previous.type === "selecting" && current.type !== "selecting";
}
function hasSelectionClearOutput(outputs) {
  return outputs.some((output) => output.type === "selection_changed" && output.selection === null);
}
function resolveTerminalReason(previous, current, event) {
  if (previous.type === "idle" || current.type !== "idle") return null;
  switch (event.type) {
    case "drop":
      return "drop";
    case "cancel":
      return "cancel";
    case "destroy":
      return "destroy";
    default:
      return null;
  }
}
function transitionPipelineState(state, event) {
  var _a;
  switch (event.type) {
    case "hold_start":
      return onHoldStart(state, event);
    case "hold_ready":
      return onHoldReady(state, event);
    case "selection_set":
      return onSelectionSet(state, event);
    case "selection_clear":
      return clearSelection(state);
    case "drag_start":
      return onDragStart(state, event);
    case "drag_over":
      return onDragOver(state, event);
    case "drop":
      return onDrop(state, event);
    case "cancel":
      return cancelPipeline(state, event.reason, (_a = event.pointerType) != null ? _a : null);
    case "destroy":
      return destroyPipeline();
  }
}
function onHoldStart(_state, event) {
  const next = {
    type: "holding",
    hold: {
      sessionId: event.sessionId,
      selection: event.selection
    }
  };
  return {
    state: next,
    outputs: [{ type: "state_changed", state: next }]
  };
}
function onHoldReady(state, event) {
  if (state.type !== "holding" || state.hold.sessionId !== event.sessionId) {
    return { state, outputs: [] };
  }
  const next = {
    type: "ready_to_drag",
    hold: state.hold
  };
  return {
    state: next,
    outputs: [{ type: "state_changed", state: next }]
  };
}
function onSelectionSet(_state, event) {
  const next = {
    type: "selecting",
    selection: {
      selection: event.selection
    }
  };
  return {
    state: next,
    outputs: [
      { type: "state_changed", state: next },
      { type: "selection_changed", selection: event.selection }
    ]
  };
}
function dragSourceFrom(state) {
  switch (state.type) {
    case "ready_to_drag":
      return state.hold.selection;
    case "selecting":
      return state.selection.selection;
    default:
      return null;
  }
}
function onDragStart(state, event) {
  var _a;
  if (state.type !== "ready_to_drag" && state.type !== "selecting") {
    return { state, outputs: [] };
  }
  const source = dragSourceFrom(state);
  if (source === null) {
    return { state, outputs: [] };
  }
  const sessionId = state.type === "ready_to_drag" ? state.hold.sessionId : event.sessionId;
  if (sessionId !== event.sessionId) {
    return { state, outputs: [] };
  }
  const next = {
    type: "dragging",
    drag: {
      sessionId: event.sessionId,
      selection: source,
      drop: event.drop,
      sourceDoc: event.sourceDoc
    }
  };
  return {
    state: next,
    outputs: [
      { type: "state_changed", state: next },
      ...dragOver({
        selection: next.drag.selection,
        drop: event.drop,
        sourceDoc: next.drag.sourceDoc,
        pointerType: (_a = event.pointerType) != null ? _a : null
      })
    ]
  };
}
function onDragOver(state, event) {
  var _a;
  if (state.type !== "dragging" || state.drag.sessionId !== event.sessionId) {
    return { state, outputs: [] };
  }
  const next = {
    type: "dragging",
    drag: {
      ...state.drag,
      drop: event.drop
    }
  };
  return {
    state: next,
    outputs: [
      { type: "state_changed", state: next },
      ...dragOver({
        selection: next.drag.selection,
        drop: event.drop,
        sourceDoc: next.drag.sourceDoc,
        pointerType: (_a = event.pointerType) != null ? _a : null
      })
    ]
  };
}
function onDrop(state, event) {
  var _a;
  if (state.type !== "dragging" || state.drag.sessionId !== event.sessionId) {
    return { state, outputs: [] };
  }
  return {
    state: IDLE_PIPELINE_STATE,
    outputs: [
      { type: "state_changed", state: IDLE_PIPELINE_STATE },
      ...drop({
        selection: state.drag.selection,
        resolution: event.resolution,
        pointerType: (_a = event.pointerType) != null ? _a : null
      })
    ]
  };
}
function dragOver(params) {
  return [
    {
      type: "drag_over",
      selection: params.selection,
      drop: params.drop,
      sourceDoc: params.sourceDoc,
      pointerType: params.pointerType
    }
  ];
}
function drop(params) {
  var _a, _b;
  if (params.resolution.type === "cancel") {
    return cancelDrop({
      selection: params.selection,
      reason: (_b = (_a = params.resolution.reason) != null ? _a : params.resolution.drop.rejectReason) != null ? _b : "no_target",
      pointerType: params.pointerType
    });
  }
  return [
    {
      type: "dropped",
      selection: params.selection,
      drop: params.resolution.drop,
      pointerType: params.pointerType
    }
  ];
}
function cancelDrop(params) {
  return [
    {
      type: "cancelled",
      selection: params.selection,
      reason: params.reason,
      pointerType: params.pointerType
    }
  ];
}
function cancelPipeline(state, reason, pointerType) {
  if (state.type === "idle") {
    return { state, outputs: [] };
  }
  const source = state.type === "holding" || state.type === "ready_to_drag" ? state.hold.selection : state.type === "selecting" ? state.selection.selection : state.drag.selection;
  return {
    state: IDLE_PIPELINE_STATE,
    outputs: [
      { type: "state_changed", state: IDLE_PIPELINE_STATE },
      ...cancelDrop({
        selection: source,
        reason,
        pointerType
      })
    ]
  };
}
function clearSelection(state) {
  if (state.type !== "selecting") {
    return { state, outputs: [] };
  }
  return {
    state: IDLE_PIPELINE_STATE,
    outputs: [
      { type: "selection_changed", selection: null },
      { type: "state_changed", state: IDLE_PIPELINE_STATE }
    ]
  };
}
function destroyPipeline() {
  return {
    state: IDLE_PIPELINE_STATE,
    outputs: [{ type: "state_changed", state: IDLE_PIPELINE_STATE }]
  };
}
var DraggerRuntime = class {
  constructor(options) {
    this.options = options;
    this.activeDragSession = null;
    this.mounted = false;
    this.nextSessionNumber = 1;
    this.ux = null;
    this.pendingCommitSessionId = null;
    this.pipeline = new DragPipeline({
      onChange: (result) => {
        var _a, _b;
        return (_b = (_a = this.options).onChange) == null ? void 0 : _b.call(_a, result);
      }
    });
  }
  get state() {
    return this.pipeline.state;
  }
  mount() {
    if (this.mounted) return;
    this.mounted = true;
    this.ux = this.buildUx();
    this.ux.mount();
  }
  destroy() {
    var _a;
    (_a = this.ux) == null ? void 0 : _a.destroy();
    this.ux = null;
    this.pendingCommitSessionId = null;
    this.endDragSession();
    this.pipeline.clear();
    this.mounted = false;
  }
  isGestureActive() {
    return this.pipeline.state.type === "dragging";
  }
  isCommitPending() {
    return this.pendingCommitSessionId !== null;
  }
  createSessionId() {
    const sessionId = `runtime-${this.nextSessionNumber}`;
    this.nextSessionNumber += 1;
    return sessionId;
  }
  beginHold(sessionId, selection, pointerType) {
    if (this.isCommitPending()) return;
    this.pipeline.enter({ type: "hold_start", sessionId, selection, pointerType });
  }
  markHoldReady(sessionId, pointerType) {
    if (this.pipeline.state.type !== "holding") return;
    if (this.pipeline.state.hold.sessionId !== sessionId) return;
    this.pipeline.enter({ type: "hold_ready", sessionId, pointerType });
  }
  /**
   * Start a drag, replacing any active session unless a commit is pending.
   * Alt selects copy mode; releaseCapture is called when the session ends or
   * an asynchronous commit begins. Locator, configuration, and planning errors propagate.
   */
  beginDrag(sessionId, selection, point, pointer, pointerType, releaseCapture, modifiers, startPoint = point) {
    if (this.isCommitPending()) return;
    this.endDragSession();
    const mode = (modifiers == null ? void 0 : modifiers.altKey) ? "copy" : "move";
    const touchStart = pointer.type === "touch" ? startPoint : void 0;
    const position = this.resolvePosition(point, selection, touchStart);
    this.activeDragSession = { sessionId, pointer, selection, position, releaseCapture, modifiers, touchStart };
    this.pipeline.enter({
      type: "drag_start",
      sessionId,
      drop: this.buildDropSnapshot(selection, position, mode),
      sourceDoc: this.options.document.getDoc(),
      pointerType
    });
  }
  /**
   * Refresh the matching drag's target and drop feedback. Omitted modifiers
   * retain their previous state; Alt selects copy mode. Other sessions or
   * pointers are ignored. Locator, configuration, and planning errors propagate.
   */
  moveDrag(sessionId, point, pointer, pointerType, modifiers) {
    var _a;
    const drag = this.activeDragSession;
    if (!drag || drag.sessionId !== sessionId || !samePointer(drag.pointer, pointer)) return;
    drag.position = this.resolvePosition(point, drag.selection, drag.touchStart);
    if (modifiers) drag.modifiers = modifiers;
    const mode = ((_a = drag.modifiers) == null ? void 0 : _a.altKey) ? "copy" : "move";
    this.pipeline.enter({
      type: "drag_over",
      sessionId: drag.sessionId,
      drop: this.buildDropSnapshot(drag.selection, drag.position, mode),
      pointerType
    });
  }
  /**
   * Resolve and commit the matching drag at the release point. Omitted modifiers
   * retain their previous state; Alt selects copy mode. Returns undefined for
   * a pending commit or a nonmatching session or pointer, otherwise a commit
   * result or a promise that settles after the host's asynchronous apply.
   * Planning and transaction rejections and host apply errors become rejected
   * results. Locator, configuration, and transaction errors before apply propagate.
   */
  commitDrop(sessionId, point, pointer, pointerType, modifiers) {
    var _a, _b, _c, _d;
    if (this.isCommitPending()) return;
    const drag = this.activeDragSession;
    if (!drag || drag.sessionId !== sessionId || !samePointer(drag.pointer, pointer)) return;
    if (modifiers) drag.modifiers = modifiers;
    const mode = ((_a = drag.modifiers) == null ? void 0 : _a.altKey) ? "copy" : "move";
    drag.position = this.resolvePosition(point, drag.selection, drag.touchStart);
    const dropSnapshot = this.buildDropSnapshot(drag.selection, drag.position, mode);
    const planned = this.plan(drag.selection, drag.position, mode);
    if (planned.type !== "ok" || !drag.position) {
      this.pipeline.enter({
        type: "drop",
        sessionId: drag.sessionId,
        resolution: this.cancelDrop(dropSnapshot, planned.type === "ok" ? "no_target" : planned.reason),
        pointerType
      });
      this.endDragSession();
      return { kind: "rejected" };
    }
    const edits = moveTx({ sourceDoc: this.options.document.getDoc(), plan: planned.value });
    if (!Array.isArray(edits)) {
      this.pipeline.enter({
        type: "drop",
        sessionId: drag.sessionId,
        resolution: this.cancelDrop(dropSnapshot, edits.reason),
        pointerType
      });
      this.endDragSession();
      return { kind: "rejected" };
    }
    const plannedEdits = edits;
    try {
      const application = (_c = (_b = this.options.commit).apply) == null ? void 0 : _c.call(_b, plannedEdits);
      if (isPromiseLike(application)) {
        this.pendingCommitSessionId = drag.sessionId;
        (_d = drag.releaseCapture) == null ? void 0 : _d.call(drag);
        drag.releaseCapture = void 0;
        return application.then(
          () => this.finishDrop(drag.sessionId, dropSnapshot, pointerType, {
            kind: "applied",
            edits: plannedEdits
          }),
          () => this.finishDrop(drag.sessionId, dropSnapshot, pointerType, { kind: "rejected" })
        );
      }
      return this.finishDrop(drag.sessionId, dropSnapshot, pointerType, { kind: "applied", edits: plannedEdits });
    } catch (e) {
      return this.finishDrop(drag.sessionId, dropSnapshot, pointerType, { kind: "rejected" });
    }
  }
  setSelection(selection) {
    this.pipeline.enter({ type: "selection_set", selection });
  }
  clearSelection() {
    this.pipeline.enter({ type: "selection_clear" });
  }
  cancel(reason = "press_cancelled", pointerType = null) {
    if (this.isCommitPending()) return;
    this.endDragSession();
    this.pipeline.enter({ type: "cancel", reason, pointerType });
  }
  clearSelectionOrCancel(reason = "press_cancelled") {
    if (this.isCommitPending()) return true;
    if (!this.isGestureActive() && this.pipeline.state.type === "selecting") {
      this.clearSelection();
      return true;
    }
    if (this.pipeline.state.type === "idle") return false;
    this.cancel(reason);
    return true;
  }
  buildUx() {
    var _a, _b, _c;
    if (typeof this.options.ux === "function") return this.options.ux(this);
    const uxConfig = (_a = this.options.ux) != null ? _a : {};
    const scheduler = (_b = this.options.scheduler) != null ? _b : {
      setTimer: (cb, ms) => setTimeout(cb, ms),
      clearTimer: (token) => clearTimeout(token)
    };
    return new DefaultUx({
      input: this.options.input,
      runtime: this,
      getDoc: () => this.options.document.getDoc(),
      sourceLineFromInput: (input) => this.options.locate.sourceLineFromInput(input),
      lineFromPoint: (point) => {
        var _a2, _b2, _c2;
        return (_c2 = (_b2 = (_a2 = this.options.locate).lineFromPoint) == null ? void 0 : _b2.call(_a2, point)) != null ? _c2 : null;
      },
      tabSize: this.config().tabSize,
      gestureConfig: () => this.resolveGestureConfig(uxConfig),
      selectionFromInput: uxConfig.selectionFromInput,
      scheduler,
      modules: (_c = uxConfig.modules) != null ? _c : []
    });
  }
  finishDrop(sessionId, drop2, pointerType, result) {
    var _a;
    if (((_a = this.activeDragSession) == null ? void 0 : _a.sessionId) !== sessionId) return { kind: "rejected" };
    this.pendingCommitSessionId = null;
    this.pipeline.enter({
      type: "drop",
      sessionId,
      resolution: result.kind === "applied" ? { type: "platform_commit", drop: drop2 } : this.cancelDrop(drop2, "commit_failed"),
      pointerType
    });
    this.endDragSession();
    return result;
  }
  resolveGestureConfig(uxConfig) {
    const raw = typeof uxConfig.gesture === "function" ? uxConfig.gesture() : uxConfig.gesture;
    return { ...DEFAULT_GESTURE_CONFIG, ...raw };
  }
  endDragSession() {
    var _a, _b;
    (_b = (_a = this.activeDragSession) == null ? void 0 : _a.releaseCapture) == null ? void 0 : _b.call(_a);
    this.activeDragSession = null;
  }
  resolvePosition(point, selection, touchStart) {
    const position = this.options.locate.resolveDropPosition(point, { selection, touchStart });
    if (!position) return null;
    const doc = position.doc;
    const line = Math.max(1, Math.min(doc.lines + 1, position.line));
    return { ...position, line };
  }
  plan(selection, position, mode) {
    if (position === null) return { type: "reject", reason: "no_target" };
    const { tabSize, listIndentUnit } = this.config();
    return planMove({
      sourceDoc: this.options.document.getDoc(),
      selection,
      position,
      tabSize,
      indentUnit: listIndentUnit,
      mode
    });
  }
  /** The drop as the indicator paints it: the planned position, where the write puts the payload, when the plan is
   * ok; the located one, with the rejection, otherwise. */
  buildDropSnapshot(selection, position, mode) {
    const planned = this.plan(selection, position, mode);
    return planned.type === "ok" ? { position: planned.value.position, mode, rejectReason: null } : { position, mode, rejectReason: planned.reason };
  }
  cancelDrop(drop2, reason) {
    return {
      type: "cancel",
      drop: drop2,
      reason
    };
  }
  config() {
    const raw = typeof this.options.config === "function" ? this.options.config() : this.options.config;
    if (!raw) {
      throw new Error("DraggerRuntime: config is required (tabSize, listIndentUnit)");
    }
    if (!(raw.tabSize > 0)) {
      throw new Error(`DraggerRuntime: config.tabSize must be positive, got ${String(raw.tabSize)}`);
    }
    if (!(raw.listIndentUnit > 0)) {
      throw new Error(
        `DraggerRuntime: config.listIndentUnit must be positive, got ${String(raw.listIndentUnit)}`
      );
    }
    return raw;
  }
};
function lineBand(view, line, options) {
  var _a;
  const doc = view.state.doc;
  if (line < 1 || line > doc.lines) return null;
  const docLine = doc.line(line);
  const parsed = parseLine(docLine.text, view.state.facet(import_state2.EditorState.tabSize));
  const bandFrom = docLine.from + parsed.quote.prefix.length + parsed.indent.raw.length;
  let left;
  if (((_a = parsed.marker) == null ? void 0 : _a.kind) === "list" && parsed.quote.prefix.length === 0) {
    const level = parsed.indent.width / resolveListIndentUnit(options);
    left = contentLeft(options, view) + level * resolveListIndentWidthPx(options, view);
  } else {
    const content = view.coordsAtPos(bandFrom, 1);
    if (!content) return null;
    left = content.left;
  }
  const block = view.lineBlockAt(docLine.from);
  return {
    left,
    right: Math.max(left, view.contentDOM.getBoundingClientRect().right),
    top: view.documentTop + block.top,
    bottom: view.documentTop + block.bottom
  };
}
function dropSeam(view, position, options) {
  const doc = position.doc;
  const { row, edge } = seamRow(position);
  if (row < 1 || row > doc.lines) return null;
  let left;
  if (position.parent) {
    const anchor = lineBand(view, position.parent.lines.startLine, options);
    if (!anchor) return null;
    left = anchor.left + resolveListIndentWidthPx(options, view);
  } else {
    left = contentLeft(options, view);
  }
  const block = view.lineBlockAt(doc.line(row).from);
  const y = edge === "top" ? block.top : edge === "below" ? block.bottom : (block.top + block.bottom) / 2;
  return {
    left,
    right: Math.max(left, view.contentDOM.getBoundingClientRect().right),
    y: view.documentTop + y
  };
}
var DROP_SEAM_CLASS = "md-dragger-drop-seam";
var DROP_SEAM_TOP_CLASS = "md-dragger-drop-seam-top";
var DROP_SEAM_BELOW_CLASS = "md-dragger-drop-seam-below";
var DROP_SEAM_CENTER_CLASS = "md-dragger-drop-seam-center";
var DROP_SEAM_COPY_CLASS = "md-dragger-drop-seam-copy";
var INVALID_CLASS = "is-invalid";
var DRAG_SOURCE_LINE_CLASS = "md-dragger-drag-source";
var SOURCE_LEVEL_STYLE_VAR = "--d-source-level";
var listIndentUnitFacet = import_state.Facet.define({
  combine: (values) => values[values.length - 1]
});
function sourceHighlightDecoration(outputs, state) {
  const selection = selectionFromOutputs(outputs);
  if (selection === null) return import_view2.Decoration.none;
  const sourceDoc = dragSelectionDoc(outputs);
  if (sourceDoc !== null && sourceDoc !== state.doc) return import_view2.Decoration.none;
  const tabSize = state.facet(import_state.EditorState.tabSize);
  const indentUnit = state.facet(listIndentUnitFacet);
  if (!(indentUnit > 0)) {
    throw new Error(
      "mdDragger: listIndentUnitFacet is not configured \u2014 mdDragger() registers it; when composing manually, add listIndentUnitFacet.of(config.listIndentUnit) to the extension array"
    );
  }
  const decorations = [];
  for (const range of selectionLineRanges(state.doc.lines, selection)) {
    for (let line = range.startLine; line <= range.endLine; line++) {
      if (line < 1 || line > state.doc.lines) continue;
      decorations.push(
        import_view2.Decoration.line({
          class: DRAG_SOURCE_LINE_CLASS,
          attributes: {
            style: `${SOURCE_LEVEL_STYLE_VAR}: ${listLevel(state.doc.line(line).text, tabSize, indentUnit)}`
          }
        }).range(state.doc.line(line).from)
      );
    }
  }
  return import_view2.Decoration.set(decorations);
}
var EDGE_CLASS = { top: DROP_SEAM_TOP_CLASS, below: DROP_SEAM_BELOW_CLASS, center: DROP_SEAM_CENTER_CLASS };
function dropSeamDecoration(outputs, state) {
  const { position, invalid, mode } = dropSeamState(outputs, state.doc);
  if (position === null) return import_view2.Decoration.none;
  const { row, edge } = seamRow(position);
  const modeClass = mode === "copy" ? ` ${DROP_SEAM_COPY_CLASS}` : "";
  return import_view2.Decoration.set([
    import_view2.Decoration.line({
      class: `${DROP_SEAM_CLASS} ${EDGE_CLASS[edge]}${invalid ? ` ${INVALID_CLASS}` : ""}${modeClass}`
    }).range(state.doc.line(row).from)
  ]);
}
function seamOffset(view, position, options) {
  const seam = dropSeam(view, position, options);
  if (!seam) return null;
  const left = contentLeft(options, view);
  return {
    left: Math.max(0, seam.left - left),
    width: Math.max(0, seam.right - seam.left)
  };
}
function createDefaultHandle(doc) {
  const handle = doc.createElement("button");
  handle.type = "button";
  handle.className = HANDLE_CLASS;
  handle.setAttribute("aria-label", "Drag markdown block");
  handle.textContent = "\u22EE\u22EE";
  return handle;
}
var BlockHandleMarker = class _BlockHandleMarker extends import_view3.GutterMarker {
  constructor(block, render) {
    super();
    this.block = block;
    this.render = render;
  }
  eq(other) {
    var _a, _b;
    return other instanceof _BlockHandleMarker && other.block.lines.startLine === this.block.lines.startLine && other.block.lines.endLine === this.block.lines.endLine && other.block.type === this.block.type && ((_a = other.block.marker) == null ? void 0 : _a.text) === ((_b = this.block.marker) == null ? void 0 : _b.text) && other.render === this.render;
  }
  toDOM(view) {
    var _a, _b;
    const doc = view.dom.ownerDocument;
    const handle = (_b = (_a = this.render) == null ? void 0 : _a.call(this, doc, this.block)) != null ? _b : createDefaultHandle(doc);
    handle.setAttribute("data-block-start", String(this.block.lines.startLine));
    return handle;
  }
};
function dragHandleGutter(options) {
  var _a;
  return (0, import_view3.gutter)({
    class: "md-dragger-gutter",
    side: (_a = options.handle) == null ? void 0 : _a.side,
    lineMarker: (view, line) => {
      var _a2;
      if (!isDraggerEnabled(options, view)) return null;
      const block = blockAtLine(view, line, options);
      if (block === null) return null;
      return new BlockHandleMarker(block, (_a2 = options.handle) == null ? void 0 : _a2.render);
    }
  });
}
function blockAtLine(view, line, options) {
  const docLine = view.state.doc.lineAt(line.from);
  if (docLine.from !== line.from) return null;
  const tabSize = resolveTabSize(options);
  const block = detectBlock(view.state.doc, docLine.number, { tabSize });
  if (!block || block.lines.startLine !== docLine.number) return null;
  const { marker } = parseLine(docLine.text, tabSize);
  return { ...block, marker };
}
var liveViews = /* @__PURE__ */ new Set();
function registerView(view) {
  liveViews.add(view);
  return () => {
    liveViews.delete(view);
  };
}
function broadcastToLiveViews(dispatch) {
  for (const view of [...liveViews]) dispatch(view);
}
function viewForDoc(doc) {
  for (const view of liveViews) {
    if (view.state.doc === doc) return view;
  }
  return null;
}
function liveViewWindows() {
  const wins = /* @__PURE__ */ new Set();
  for (const view of liveViews) {
    const win = view.dom.ownerDocument.defaultView;
    if (win) wins.add(win);
  }
  return [...wins];
}
var pointerDoc = null;
function withPointerDocument(doc, run) {
  const prev = pointerDoc;
  pointerDoc = doc;
  try {
    return run();
  } finally {
    pointerDoc = prev;
  }
}
function pointerDocument() {
  return pointerDoc;
}
function frameScale(frame) {
  const rect = frame.getBoundingClientRect();
  return {
    rect,
    sx: frame.offsetWidth > 0 && rect.width > 0 ? rect.width / frame.offsetWidth : 1,
    sy: frame.offsetHeight > 0 && rect.height > 0 ? rect.height / frame.offsetHeight : 1
  };
}
function pointInChildFrame(frame, x, y) {
  const doc = frame.contentDocument;
  if (!doc) return null;
  const { rect, sx, sy } = frameScale(frame);
  return {
    doc,
    x: (x - rect.left) / sx - frame.clientLeft,
    y: (y - rect.top) / sy - frame.clientTop
  };
}
function pointInParentFrame(frame, x, y) {
  const { rect, sx, sy } = frameScale(frame);
  return {
    doc: frame.ownerDocument,
    x: rect.left + (frame.clientLeft + x) * sx,
    y: rect.top + (frame.clientTop + y) * sy
  };
}
function pointInTopDocument(doc, x, y) {
  var _a, _b;
  let frame = (_a = doc.defaultView) == null ? void 0 : _a.frameElement;
  while (frame) {
    const next = pointInParentFrame(frame, x, y);
    doc = next.doc;
    x = next.x;
    y = next.y;
    frame = (_b = doc.defaultView) == null ? void 0 : _b.frameElement;
  }
  return { doc, x, y };
}
function locateEditor(x, y, doc, depth = 0) {
  var _a;
  if (liveViews.size === 0 || depth > 4) return null;
  const hit = doc.elementFromPoint(x, y);
  if (hit) {
    for (const view of liveViews) {
      if (view.dom.contains(hit)) return { view, x, y };
    }
    const frame2 = hit.tagName === "IFRAME" ? hit : null;
    const inner = frame2 ? pointInChildFrame(frame2, x, y) : null;
    if (inner) {
      const found = locateEditor(inner.x, inner.y, inner.doc, depth + 1);
      if (found) return found;
    }
  }
  for (const view of liveViews) {
    if (view.dom.ownerDocument !== doc) continue;
    const rect = view.dom.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      return { view, x, y };
    }
  }
  if (hit) return null;
  const frame = (_a = doc.defaultView) == null ? void 0 : _a.frameElement;
  if (!frame) return null;
  const parent = pointInParentFrame(frame, x, y);
  return locateEditor(parent.x, parent.y, parent.doc, depth + 1);
}
function applyCommit(edits) {
  for (const edit of edits) {
    const view = viewForDoc(edit.doc);
    if (!view || edit.changes.length === 0) continue;
    view.dispatch({ changes: edit.changes });
    if (edits.length === 1) view.focus();
  }
}
var theWindow = (win) => win;
var itsDocument = (win) => win.document;
function pointerInput(view) {
  const bindings = /* @__PURE__ */ new Set();
  let pointerDown = false;
  let activePointerId = null;
  let lastPoint = null;
  let lastPointer = null;
  let lastPointerDocument = null;
  const ownerWindow = () => {
    const win = view.dom.ownerDocument.defaultView;
    if (!win) throw new Error("md-dragger: editor document has no window");
    return win;
  };
  const capture = (options) => ({
    capture: typeof options === "boolean" ? options : options.capture === true
  });
  const syncWindows = () => {
    const next = /* @__PURE__ */ new Set([ownerWindow(), ...liveViewWindows()]);
    for (const binding of bindings) {
      for (const win of binding.windows) {
        if (next.has(win)) continue;
        binding.on(win).removeEventListener(binding.type, binding.listener, capture(binding.options));
        binding.windows.delete(win);
      }
      for (const win of next) {
        if (binding.windows.has(win)) continue;
        binding.on(win).addEventListener(binding.type, binding.listener, binding.options);
        binding.windows.add(win);
      }
    }
  };
  const listen = (on, type, handler, options) => {
    const binding = {
      on,
      type,
      listener: handler,
      options,
      windows: /* @__PURE__ */ new Set()
    };
    bindings.add(binding);
    syncWindows();
    return () => {
      bindings.delete(binding);
      for (const win of binding.windows) {
        binding.on(win).removeEventListener(binding.type, binding.listener, capture(binding.options));
      }
      binding.windows.clear();
    };
  };
  const deliver = (event, run) => {
    var _a;
    const win = event.view;
    withPointerDocument((_a = win == null ? void 0 : win.document) != null ? _a : null, run);
  };
  const measure = (win) => ({
    id: win,
    left: win.screenX,
    top: win.screenY,
    width: win.innerWidth,
    height: win.innerHeight
  });
  const deliverPointer = (event, run) => {
    var _a, _b, _c, _d;
    const originWin = (_a = event.view) != null ? _a : null;
    const viewports = liveViewWindows().map(measure);
    const origin = originWin ? (_b = viewports.find((viewport) => viewport.id === originWin)) != null ? _b : measure(originWin) : null;
    const space = pointInViewport(origin, event.clientX, event.clientY, event.screenX, event.screenY, viewports);
    const doc = (_d = (_c = space == null ? void 0 : space.viewport.id.document) != null ? _c : originWin == null ? void 0 : originWin.document) != null ? _d : null;
    const point = space ? { x: space.x, y: space.y } : { x: event.clientX, y: event.clientY };
    withPointerDocument(doc, () => run(point));
  };
  return {
    onPress: (handler) => {
      const listener = (event) => {
        pointerDown = true;
        activePointerId = event.pointerId;
        lastPoint = null;
        lastPointer = null;
        lastPointerDocument = null;
        syncWindows();
        deliver(
          event,
          () => handler({
            point: { x: event.clientX, y: event.clientY },
            pointer: { id: event.pointerId, type: event.pointerType },
            button: event.button,
            modifiers: {
              altKey: event.altKey,
              ctrlKey: event.ctrlKey,
              metaKey: event.metaKey,
              shiftKey: event.shiftKey
            },
            native: event,
            claim: () => claimPointerEvent(event),
            capture: () => capturePointer(view.dom, event.pointerId),
            releaseCapture: () => releasePointerCapture(view.dom, event.pointerId)
          })
        );
      };
      view.dom.addEventListener("pointerdown", listener, true);
      return () => view.dom.removeEventListener("pointerdown", listener, true);
    },
    onMove: (handler) => {
      const listener = (event) => {
        if (event.buttons === 0 && event.pointerId === activePointerId) {
          pointerDown = false;
          activePointerId = null;
          lastPoint = null;
          lastPointer = null;
          lastPointerDocument = null;
        }
        deliverPointer(event, (point) => {
          const pointer = { id: event.pointerId, type: event.pointerType };
          if (pointerDown && activePointerId === event.pointerId) {
            lastPoint = point;
            lastPointer = pointer;
            lastPointerDocument = pointerDocument();
          }
          handler({
            point,
            pointer,
            buttons: event.buttons,
            modifiers: {
              altKey: event.altKey,
              ctrlKey: event.ctrlKey,
              metaKey: event.metaKey,
              shiftKey: event.shiftKey
            },
            native: event,
            claim: () => claimPointerEvent(event)
          });
        });
      };
      const keyListener = (event) => {
        if (!pointerDown || !lastPoint || !lastPointer) return;
        if (event.key === "Alt" || event.key === "Control" || event.key === "Meta" || event.key === "Shift") {
          const point = lastPoint;
          const pointer = lastPointer;
          withPointerDocument(
            lastPointerDocument,
            () => handler({
              point,
              pointer,
              buttons: 1,
              modifiers: {
                altKey: event.altKey,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                shiftKey: event.shiftKey
              },
              native: event
            })
          );
        }
      };
      const unlisten = [
        listen(theWindow, "pointermove", listener, { capture: true, passive: false }),
        listen(theWindow, "keydown", keyListener, true),
        listen(theWindow, "keyup", keyListener, true)
      ];
      return () => {
        for (const off of unlisten) off();
      };
    },
    onRelease: (handler) => {
      const listener = (event) => {
        pointerDown = false;
        activePointerId = null;
        lastPoint = null;
        lastPointer = null;
        lastPointerDocument = null;
        deliverPointer(
          event,
          (point) => handler({
            point,
            pointer: { id: event.pointerId, type: event.pointerType },
            modifiers: {
              altKey: event.altKey,
              ctrlKey: event.ctrlKey,
              metaKey: event.metaKey,
              shiftKey: event.shiftKey
            },
            native: event,
            claim: () => claimPointerEvent(event),
            releaseCapture: () => releasePointerCapture(view.dom, event.pointerId)
          })
        );
      };
      return listen(theWindow, "pointerup", listener, { capture: true, passive: false });
    },
    onCancel: (handler) => {
      const pointerCancelListener = (event) => {
        releasePointerCapture(view.dom, event.pointerId);
        const win = event.view;
        const retarget = pointerDown && (!!(win == null ? void 0 : win.frameElement) || liveViewWindows().some((other) => other !== win));
        if (retarget) return;
        pointerDown = false;
        activePointerId = null;
        lastPoint = null;
        lastPointer = null;
        lastPointerDocument = null;
        handler({
          pointer: { id: event.pointerId, type: event.pointerType },
          reason: "pointer_cancelled",
          native: event,
          releaseCapture: () => releasePointerCapture(view.dom, event.pointerId)
        });
      };
      const cancelFallback = () => {
        pointerDown = false;
        activePointerId = null;
        lastPoint = null;
        lastPointer = null;
        lastPointerDocument = null;
        handler({
          pointer: { id: -1, type: null },
          reason: "pointer_cancelled"
        });
      };
      const onWindowBlur = () => {
        if (pointerDown) return;
        cancelFallback();
      };
      const onVisibilityChange = () => {
        if (view.dom.ownerDocument.visibilityState === "hidden") cancelFallback();
      };
      const unlisten = [
        listen(theWindow, "pointercancel", pointerCancelListener, { capture: true, passive: false }),
        listen(theWindow, "blur", onWindowBlur, false),
        listen(itsDocument, "visibilitychange", onVisibilityChange, false)
      ];
      return () => {
        for (const off of unlisten) off();
      };
    },
    onEscape: (handler) => {
      const listener = (event) => {
        if (event.key !== "Escape") return;
        if (handler()) {
          event.preventDefault();
          event.stopPropagation();
        }
      };
      return listen(theWindow, "keydown", listener, true);
    }
  };
}
function nativePointerEvent(value) {
  return typeof value === "object" && value !== null && typeof value.pointerId === "number" ? value : null;
}
function elementTarget(event) {
  if (typeof event !== "object" || event === null || !("target" in event)) return null;
  const target = event.target;
  return typeof target === "object" && target !== null && target.nodeType === 1 ? target : null;
}
function claimPointerEvent(event) {
  event.preventDefault();
  event.stopPropagation();
}
function capturePointer(target, pointerId) {
  try {
    target.setPointerCapture(pointerId);
  } catch (e) {
  }
}
function releasePointerCapture(target, pointerId) {
  try {
    target.releasePointerCapture(pointerId);
  } catch (e) {
  }
}
function sourceLineFromInput(view, input) {
  var _a;
  const target = elementTarget(nativePointerEvent(input.native));
  const handle = (_a = target == null ? void 0 : target.closest(`.${HANDLE_CLASS}`)) != null ? _a : null;
  if (!handle || !view.dom.contains(handle)) return null;
  const fromAttr = Number(handle.getAttribute("data-block-start"));
  if (Number.isInteger(fromAttr) && fromAttr >= 1 && fromAttr <= view.state.doc.lines) {
    return fromAttr;
  }
  return lineAtPoint(view, input.point);
}
function lineAtPoint(view, point) {
  const contentRect = view.contentDOM.getBoundingClientRect();
  if (point.y <= contentRect.top) return 1;
  if (point.y >= contentRect.bottom) return view.state.doc.lines + 1;
  const pos = view.posAtCoords({ x: Math.max(contentRect.left + 1, point.x), y: point.y }, false);
  if (typeof pos !== "number") return null;
  return view.state.doc.lineAt(pos).number;
}
function resolveDropPosition(view, point, selection, sourceIndentWidth, targetIndentWidth, options, sourceDoc) {
  const hitLine = lineAtPoint(view, point);
  if (hitLine === null) return null;
  const doc = view.state.doc;
  const tabSize = view.state.facet(import_state4.EditorState.tabSize);
  const indentUnit = resolveListIndentUnit(options);
  const inDoc = hitLine >= 1 && hitLine <= doc.lines;
  const row = inDoc ? view.lineBlockAt(doc.line(hitLine).from) : null;
  const below = row ? point.y > view.documentTop + (row.top + row.bottom) / 2 : hitLine > doc.lines;
  const boundary = row ? doc.lineAt(below ? row.to : row.from).number : hitLine;
  return locateDropPosition({
    doc,
    sourceDoc,
    selection,
    hitLine: boundary,
    belowMid: below,
    sourceIndentWidth,
    targetIndentWidth,
    tabSize,
    indentUnit
  });
}
function resolveDropPositionAtPoint(sourceView, point, selection, options, touchStart) {
  var _a;
  const source = selection.blocks[0];
  if (!source) return null;
  const sourceDoc = sourceView.state.doc;
  if (source.lines.startLine < 1 || source.lines.startLine > sourceDoc.lines) return null;
  const indentUnit = resolveListIndentUnit(options);
  const sourceIndentWidth = source.type === "list-item" ? parseLine(sourceDoc.line(source.lines.startLine).text, sourceView.state.facet(import_state4.EditorState.tabSize)).indent.width : 0;
  const space = (_a = pointerDocument()) != null ? _a : sourceView.dom.ownerDocument;
  const targetHit = locateEditor(point.x, point.y, space);
  if (!targetHit) return null;
  const targetPoint = { x: targetHit.x, y: targetHit.y };
  let targetIndentWidth = sourceIndentWidth;
  if (source.type === "list-item" || ADAPTABLE_BLOCKS.has(source.type)) {
    const stepPx = resolveListIndentWidthPx(options, targetHit.view);
    if (stepPx > 0) {
      if (touchStart && targetHit.view === sourceView) {
        const direction = sourceView.textDirection === import_view5.Direction.RTL ? -1 : 1;
        targetIndentWidth = Math.max(
          0,
          sourceIndentWidth + Math.round(direction * (point.x - touchStart.x) / stepPx) * indentUnit
        );
      } else {
        const left = contentLeft(options, targetHit.view);
        const horizontalSteps = Math.max(0, Math.round((targetPoint.x - left) / stepPx));
        targetIndentWidth = horizontalSteps * indentUnit;
      }
    }
  }
  const position = resolveDropPosition(
    targetHit.view,
    targetPoint,
    selection,
    sourceIndentWidth,
    targetIndentWidth,
    options,
    sourceDoc
  );
  if (position === null) return null;
  return snapDrop({
    raw: position,
    sourceDoc,
    selection,
    sourceIndentWidth,
    targetIndentWidth,
    tabSize: targetHit.view.state.facet(import_state4.EditorState.tabSize),
    indentUnit
  });
}
function lineAtScreenPoint(point, doc) {
  var _a;
  const hit = locateEditor(point.x, point.y, (_a = pointerDocument()) != null ? _a : doc);
  if (!hit) return null;
  return lineAtPoint(hit.view, { x: hit.x, y: hit.y });
}
var dragTransitionEffect = import_state3.StateEffect.define();
function dragRuntime(options) {
  return import_view4.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.runtime = null;
        this.unregisterView = null;
        this.destroyed = false;
        var _a;
        if (!isDraggerEnabled(options, view)) return;
        this.unregisterView = registerView(view);
        const locateOverride = resolvePerView(options.locate, view);
        const externalTarget = resolvePerView(options.externalTarget, view);
        const ux = resolvePerView(options.ux, view);
        const commit = (_a = resolvePerView(options.commit, view)) != null ? _a : { apply: applyCommit };
        const rawInput = pointerInput(view);
        const input = {
          ...rawInput,
          onPress: (handler) => rawInput.onPress((press) => {
            if (isDraggerEnabled(options, view)) handler(press);
          })
        };
        this.runtime = new DraggerRuntime({
          input,
          document: {
            getDoc: () => view.state.doc
          },
          locate: {
            sourceLineFromInput: (input2) => {
              var _a2, _b;
              return (_b = (_a2 = locateOverride == null ? void 0 : locateOverride.sourceLineFromInput) == null ? void 0 : _a2.call(locateOverride, input2)) != null ? _b : sourceLineFromInput(view, input2);
            },
            resolveDropPosition: (point, context) => resolveDropPositionWithExternalTarget(
              externalTarget == null ? void 0 : externalTarget.resolveDropPosition,
              (fallbackPoint, fallbackContext) => {
                var _a2, _b;
                return (_b = (_a2 = locateOverride == null ? void 0 : locateOverride.resolveDropPosition) == null ? void 0 : _a2.call(locateOverride, fallbackPoint, fallbackContext)) != null ? _b : resolveDropPositionAtPoint(
                  view,
                  fallbackPoint,
                  fallbackContext.selection,
                  options,
                  fallbackContext.touchStart
                );
              },
              point,
              context
            ),
            lineFromPoint: (point) => {
              var _a2, _b, _c;
              return (_c = (_b = (_a2 = locateOverride == null ? void 0 : locateOverride.lineFromPoint) == null ? void 0 : _a2.call(locateOverride, point)) != null ? _b : lineAtScreenPoint(point, view.dom.ownerDocument)) != null ? _c : lineAtPoint(view, point);
            }
          },
          commit,
          onChange: (output) => {
            var _a2;
            const hasDragOutput = output.outputs.some(
              (o) => o.type === "drag_source_changed" || o.type === "drag_over" || o.type === "dropped" || o.type === "cancelled" || o.type === "terminal"
            );
            if (hasDragOutput) {
              broadcastToLiveViews((v) => v.dispatch({ effects: dragTransitionEffect.of(output) }));
            } else if (!this.destroyed) {
              view.dispatch({ effects: dragTransitionEffect.of(output) });
            }
            (_a2 = options.onChange) == null ? void 0 : _a2.call(options, output);
          },
          config: () => {
            const raw = typeof options.config === "function" ? options.config() : options.config;
            return resolveConfig({
              tabSize: view.state.facet(import_state3.EditorState.tabSize),
              listIndentUnit: raw.listIndentUnit
            });
          },
          ux
        });
        this.runtime.mount();
      }
      destroy() {
        var _a, _b;
        this.destroyed = true;
        (_a = this.unregisterView) == null ? void 0 : _a.call(this);
        (_b = this.runtime) == null ? void 0 : _b.destroy();
      }
    }
  );
}
function resolveDropPositionWithExternalTarget(resolveExternal, resolveFallback, point, context) {
  const external = resolveExternal == null ? void 0 : resolveExternal(point, context);
  return external === void 0 ? resolveFallback(point, context) : external;
}
function scrollPort(getDoc = () => document) {
  return {
    nudge(point, cfg) {
      var _a;
      const scroller = (_a = getDoc().elementFromPoint(point.x, point.y)) == null ? void 0 : _a.closest(".cm-scroller");
      if (!scroller) return;
      const rect = scroller.getBoundingClientRect();
      let dy = 0;
      const top = point.y - rect.top;
      const bottom = rect.bottom - point.y;
      if (top >= 0 && top < cfg.edgeZonePx) {
        dy = -cfg.maxSpeedPx * (1 - top / cfg.edgeZonePx);
      } else if (bottom >= 0 && bottom < cfg.edgeZonePx) {
        dy = cfg.maxSpeedPx * (1 - bottom / cfg.edgeZonePx);
      }
      if (dy !== 0) scroller.scrollTop += dy;
    }
  };
}
var editorAttributes = import_view.EditorView.editorAttributes.of({ class: EDITOR_CLASS });
function mdDragger(options) {
  return [
    editorAttributes,
    listIndentUnitFacet.of(resolveListIndentUnit(options)),
    dragHandleGutter(options),
    dragRuntime(options)
  ];
}

// node_modules/.pnpm/md-dragger@3.2.0_@codemirror+state@6.7.6_@codemirror+view@6.43.15/node_modules/md-dragger/dist/npm/domain.mjs
function isHorizontalRuleLine2(text) {
  if (!text) return false;
  const trimmed = text.trim();
  if (trimmed.length < 3) return false;
  return /^([-*_])(?:\s*\1){2,}$/.test(trimmed);
}
function isCalloutLine2(text) {
  if (!text) return false;
  return /^(\s*> ?)+\s*\[!/.test(text.trimStart());
}
function isTableLine2(text) {
  if (!text) return false;
  return text.trimStart().startsWith("|");
}
function isMathFenceLine2(text) {
  if (!text) return false;
  return text.trimStart().startsWith("$$");
}
function isCodeFenceLine2(text) {
  if (!text) return false;
  return text.trimStart().startsWith("```");
}
function isCommentFenceLine2(text) {
  if (!text) return false;
  return text.trimStart().startsWith("%%");
}
function isSingleLineFence2(text, marker) {
  const trimmed = text.trimStart();
  if (!trimmed.startsWith(marker)) return false;
  return trimmed.slice(marker.length).includes(marker);
}
function singleLineFenceBody(text, marker) {
  const trimmed = text.trim();
  if (!trimmed.startsWith(marker) || !trimmed.endsWith(marker) || trimmed.length < marker.length * 2) return null;
  return trimmed.slice(marker.length, -marker.length).trim();
}
var BlockType = /* @__PURE__ */ ((BlockType2) => {
  BlockType2["Paragraph"] = "paragraph";
  BlockType2["Heading"] = "heading";
  BlockType2["ListItem"] = "list-item";
  BlockType2["CodeBlock"] = "code-block";
  BlockType2["Blockquote"] = "blockquote";
  BlockType2["Table"] = "table";
  BlockType2["MathBlock"] = "math-block";
  BlockType2["Callout"] = "callout";
  BlockType2["Comment"] = "comment";
  BlockType2["HorizontalRule"] = "hr";
  BlockType2["Unknown"] = "unknown";
  return BlockType2;
})(BlockType || {});
var FENCE_DEFS2 = [
  { type: "code-block", isMatch: isCodeFenceLine2, keepUnclosed: true },
  { type: "math-block", isMatch: isMathFenceLine2, allowSingleLineMarker: "$$" },
  { type: "comment", isMatch: isCommentFenceLine2, allowSingleLineMarker: "%%" }
];
var fenceLazyScanCache2 = /* @__PURE__ */ new WeakMap();
function assignFenceRangeByLine2(fenceByLine, type, startLine, endLine) {
  const entry = { type, range: { startLine, endLine } };
  for (let i = startLine; i <= endLine; i++) {
    fenceByLine.set(i, entry);
  }
}
function createFenceLazyScanState2() {
  return {
    scannedUntilLine: 0,
    openFence: null,
    fullyScanned: false,
    fenceByLine: /* @__PURE__ */ new Map()
  };
}
function getFenceLazyScanState2(doc) {
  const cached = fenceLazyScanCache2.get(doc);
  if (cached) return cached;
  const created = createFenceLazyScanState2();
  fenceLazyScanCache2.set(doc, created);
  return created;
}
function scanFenceLine2(state, lineNumber, text) {
  if (state.openFence) {
    if (state.openFence.isMatch(text)) {
      assignFenceRangeByLine2(state.fenceByLine, state.openFence.type, state.openFence.startLine, lineNumber);
      state.openFence = null;
    }
    return;
  }
  for (const def of FENCE_DEFS2) {
    if (!def.isMatch(text)) continue;
    if (def.allowSingleLineMarker && isSingleLineFence2(text, def.allowSingleLineMarker)) {
      assignFenceRangeByLine2(state.fenceByLine, def.type, lineNumber, lineNumber);
    } else {
      state.openFence = {
        type: def.type,
        startLine: lineNumber,
        isMatch: def.isMatch,
        keepUnclosed: def.keepUnclosed
      };
    }
    return;
  }
}
function finalizeFenceStateAtDocEnd2(state, doc) {
  var _a;
  while (state.openFence && !state.openFence.keepUnclosed) {
    const resumeFrom = state.openFence.startLine + 1;
    state.openFence = null;
    for (let cursor = resumeFrom; cursor <= doc.lines; cursor++) {
      scanFenceLine2(state, cursor, doc.line(cursor).text);
    }
  }
  if ((_a = state.openFence) == null ? void 0 : _a.keepUnclosed) {
    assignFenceRangeByLine2(
      state.fenceByLine,
      state.openFence.type,
      state.openFence.startLine,
      state.openFence.startLine
    );
  }
  state.openFence = null;
  state.fullyScanned = true;
}
function ensureFenceScanComplete2(doc) {
  const state = getFenceLazyScanState2(doc);
  if (state.fullyScanned) return state;
  let cursor = state.scannedUntilLine + 1;
  while (cursor <= doc.lines) {
    scanFenceLine2(state, cursor, doc.line(cursor).text);
    cursor++;
  }
  state.scannedUntilLine = Math.max(state.scannedUntilLine, cursor - 1);
  finalizeFenceStateAtDocEnd2(state, doc);
  return state;
}
function findFencedBlock2(doc, lineNumber) {
  var _a;
  if (lineNumber < 1 || lineNumber > doc.lines) return null;
  const state = ensureFenceScanComplete2(doc);
  return (_a = state.fenceByLine.get(lineNumber)) != null ? _a : null;
}
function indentWidth2(raw, tabSize) {
  let width = 0;
  for (const ch of raw) {
    width += ch === "	" ? tabSize : 1;
  }
  return width;
}
function splitQuote2(line) {
  const match = line.match(/^(\s*> ?)+/);
  if (!match) return { prefix: "", depth: 0, rest: line };
  const prefix = match[0];
  return {
    prefix,
    depth: (prefix.match(/>/g) || []).length,
    rest: line.slice(prefix.length)
  };
}
function parseMarkerAndBody2(rest) {
  var _a;
  const indentMatch = rest.match(/^(\s*)/);
  const indentRaw = (_a = indentMatch == null ? void 0 : indentMatch[1]) != null ? _a : "";
  const afterIndent = rest.slice(indentRaw.length);
  const headingMatch = afterIndent.match(/^(#{1,6})\s+/);
  if (headingMatch) {
    const text = headingMatch[0];
    const level = headingMatch[1].length;
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "heading", text, level },
      body: afterIndent.slice(text.length)
    };
  }
  if (isHorizontalRuleLine2(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "hr", text: afterIndent },
      body: ""
    };
  }
  if (isCodeFenceLine2(afterIndent)) {
    const info = afterIndent.replace(/^```\s*/, "").trim() || void 0;
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "fence", text: afterIndent, fence: "code", info },
      body: ""
    };
  }
  if (isMathFenceLine2(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "fence", text: afterIndent, fence: "math" },
      body: ""
    };
  }
  if (isCommentFenceLine2(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "fence", text: afterIndent, fence: "comment" },
      body: ""
    };
  }
  if (isTableLine2(afterIndent)) {
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "table-row", text: afterIndent },
      body: ""
    };
  }
  if (isCalloutLine2(afterIndent) || /^\[![^\]]+\]/.test(afterIndent)) {
    const m = afterIndent.match(/^\[!([^\]]+)\]\s*/);
    if (m) {
      return {
        indent: { raw: indentRaw, width: 0 },
        marker: { kind: "callout", text: m[0], calloutType: m[1] },
        body: afterIndent.slice(m[0].length)
      };
    }
  }
  const taskMatch = afterIndent.match(/^([-*+])\s\[([ xX])\]\s+/);
  if (taskMatch) {
    const text = taskMatch[0];
    const checked = taskMatch[2] !== " ";
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "list", text, markerType: "task", checked },
      body: afterIndent.slice(text.length)
    };
  }
  const unorderedMatch = afterIndent.match(/^([-*+])\s+/);
  if (unorderedMatch) {
    const text = unorderedMatch[0];
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "list", text, markerType: "unordered" },
      body: afterIndent.slice(text.length)
    };
  }
  const orderedMatch = afterIndent.match(/^(\d+)[.)]\s+/);
  if (orderedMatch) {
    const text = orderedMatch[0];
    return {
      indent: { raw: indentRaw, width: 0 },
      marker: { kind: "list", text, markerType: "ordered" },
      body: afterIndent.slice(text.length)
    };
  }
  return {
    indent: { raw: indentRaw, width: 0 },
    marker: null,
    body: afterIndent
  };
}
function parseLine2(text, tabSize) {
  const { prefix, depth, rest } = splitQuote2(text);
  const { indent, marker, body } = parseMarkerAndBody2(rest);
  return {
    raw: text,
    quote: { depth, prefix },
    indent: {
      raw: indent.raw,
      width: indentWidth2(indent.raw, tabSize)
    },
    marker,
    body
  };
}
function isListLine2(p) {
  var _a;
  return ((_a = p.marker) == null ? void 0 : _a.kind) === "list";
}
function listMarkerText2(p) {
  var _a;
  return ((_a = p.marker) == null ? void 0 : _a.kind) === "list" ? p.marker.text : "";
}
function listMarkerType2(p) {
  var _a;
  return ((_a = p.marker) == null ? void 0 : _a.kind) === "list" ? p.marker.markerType : null;
}
function formatIndent2(width, tabSize, sample = " ") {
  const safeWidth = Math.max(0, width);
  if (safeWidth === 0) return "";
  if (sample.includes("	")) {
    const tabs = Math.floor(safeWidth / tabSize);
    const spaces = safeWidth - tabs * tabSize;
    return "	".repeat(tabs) + " ".repeat(spaces);
  }
  return " ".repeat(safeWidth);
}
var lineMapCache2 = /* @__PURE__ */ new WeakMap();
var EMPTY_LINE_META2 = {
  isEmpty: true,
  isList: false,
  isCallout: false,
  isTable: false,
  isHr: false,
  indentWidth: 0,
  leadWidth: 0,
  quoteDepth: 0
};
function createLineMetaFromText2(text, tabSize) {
  const parsed = parseLine2(text, tabSize);
  const isEmpty = text.trim().length === 0;
  const prefix = parsed.quote.prefix;
  return {
    isEmpty,
    isList: isListLine2(parsed),
    isCallout: isCalloutLine2(text),
    isTable: text.trimStart().startsWith("|"),
    isHr: isHorizontalRuleLine2(text),
    indentWidth: parsed.indent.width,
    leadWidth: parsed.quote.depth > 0 ? indentWidth2(prefix.slice(0, prefix.length - prefix.trimStart().length), tabSize) : parsed.indent.width,
    quoteDepth: parsed.quote.depth
  };
}
function listOwnsLine2(list, line) {
  if (list.quoteDepth === 0 && line.quoteDepth > 0) return line.leadWidth > list.indentWidth;
  if (line.indentWidth <= list.indentWidth) return false;
  if (list.quoteDepth === 0) return true;
  return line.quoteDepth > 0 ? line.leadWidth >= list.leadWidth : line.leadWidth > list.leadWidth;
}
function createLineMetaArray2(doc, tabSize) {
  var _a;
  const lineMeta = Array(doc.lines + 1);
  lineMeta[0] = EMPTY_LINE_META2;
  for (let i = 1; i <= doc.lines; i++) {
    lineMeta[i] = createLineMetaFromText2((_a = doc.line(i).text) != null ? _a : "", tabSize);
  }
  return lineMeta;
}
function buildLineMapIndexes2(lineMeta, totalLines) {
  var _a, _b, _c;
  const prevNonEmpty = new Int32Array(totalLines + 2);
  const nextNonEmpty = new Int32Array(totalLines + 2);
  const prevListLine = new Int32Array(totalLines + 2);
  const listParentLine = new Int32Array(totalLines + 2);
  const listSubtreeEndLine = new Int32Array(totalLines + 2);
  let previous = 0;
  let previousList = 0;
  const listStack = [];
  for (let i = 1; i <= totalLines; i++) {
    const meta = (_a = lineMeta[i]) != null ? _a : EMPTY_LINE_META2;
    if (!meta.isEmpty) {
      previous = i;
    }
    prevNonEmpty[i] = previous;
    if (meta.isEmpty) {
      prevListLine[i] = previousList;
      continue;
    }
    while (listStack.length > 0) {
      const topLine = listStack[listStack.length - 1];
      const topMeta = (_b = lineMeta[topLine]) != null ? _b : EMPTY_LINE_META2;
      if (listOwnsLine2(topMeta, meta)) {
        break;
      }
      listStack.pop();
    }
    for (const ancestorLine of listStack) {
      listSubtreeEndLine[ancestorLine] = i;
    }
    prevListLine[i] = previousList;
    if (!meta.isList) {
      continue;
    }
    listParentLine[i] = listStack.length > 0 ? listStack[listStack.length - 1] : 0;
    listSubtreeEndLine[i] = i;
    listStack.push(i);
    previousList = i;
  }
  let next = 0;
  for (let i = totalLines; i >= 1; i--) {
    const meta = (_c = lineMeta[i]) != null ? _c : EMPTY_LINE_META2;
    if (!meta.isEmpty) {
      next = i;
    }
    nextNonEmpty[i] = next;
  }
  return {
    prevNonEmpty,
    nextNonEmpty,
    prevListLine,
    listParentLine,
    listSubtreeEndLine
  };
}
function createLineMapFromMeta2(doc, tabSize, lineMeta) {
  const indexes = buildLineMapIndexes2(lineMeta, doc.lines);
  return {
    doc,
    lineMeta,
    prevNonEmpty: indexes.prevNonEmpty,
    nextNonEmpty: indexes.nextNonEmpty,
    prevListLine: indexes.prevListLine,
    listParentLine: indexes.listParentLine,
    listSubtreeEndLine: indexes.listSubtreeEndLine,
    tabSize
  };
}
function buildLineMap2(doc, options) {
  const tabSize = options.tabSize;
  const lineMeta = createLineMetaArray2(doc, tabSize);
  return createLineMapFromMeta2(doc, tabSize, lineMeta);
}
function getCachedLineMapForDoc2(doc, tabSize) {
  var _a, _b;
  if (!doc || typeof doc !== "object") return null;
  return (_b = (_a = lineMapCache2.get(doc)) == null ? void 0 : _a.get(tabSize)) != null ? _b : null;
}
function setCachedLineMapForDoc2(doc, tabSize, lineMap) {
  const byTabSize = lineMapCache2.get(doc);
  if (byTabSize) {
    byTabSize.set(tabSize, lineMap);
    return;
  }
  lineMapCache2.set(doc, /* @__PURE__ */ new Map([[tabSize, lineMap]]));
}
function getLineMap2(doc, options) {
  const tabSize = options.tabSize;
  if (!doc || typeof doc !== "object") {
    return buildLineMap2(doc, { tabSize });
  }
  const cached = getCachedLineMapForDoc2(doc, tabSize);
  if (cached) {
    return cached;
  }
  const built = buildLineMap2(doc, { tabSize });
  setCachedLineMapForDoc2(doc, tabSize, built);
  return built;
}
function peekCachedLineMap2(doc, options) {
  const tabSize = options.tabSize;
  if (!doc || typeof doc !== "object") return null;
  return getCachedLineMapForDoc2(doc, tabSize);
}
function getLineMetaAt2(lineMap, lineNumber) {
  var _a;
  if (lineNumber < 1 || lineNumber >= lineMap.lineMeta.length) return null;
  return (_a = lineMap.lineMeta[lineNumber]) != null ? _a : null;
}
function listItemContaining2(lineMap, line, parentLine) {
  if (line < 1 || line > lineMap.doc.lines) return null;
  let head = lineMap.lineMeta[line].isList ? line : lineMap.prevListLine[line];
  while (head > 0 && lineMap.listSubtreeEndLine[head] < line) head = lineMap.listParentLine[head];
  while (head > 0 && lineMap.listParentLine[head] !== parentLine) head = lineMap.listParentLine[head];
  return head > 0 ? head : null;
}
function quoteRunAt2(lineMap, line) {
  let startLine = line;
  while (startLine > 1 && lineMap.lineMeta[startLine - 1].quoteDepth > 0) startLine--;
  let endLine = line;
  while (endLine < lineMap.doc.lines && lineMap.lineMeta[endLine + 1].quoteDepth > 0) endLine++;
  return { startLine, endLine };
}
function detectBlockType2(lineText, tabSize) {
  var _a, _b, _c, _d, _e, _f;
  const p = parseLine2(lineText, tabSize);
  if (((_a = p.marker) == null ? void 0 : _a.kind) === "heading") return "heading";
  if (((_b = p.marker) == null ? void 0 : _b.kind) === "hr") return "hr";
  if (((_c = p.marker) == null ? void 0 : _c.kind) === "list") return "list-item";
  if (((_d = p.marker) == null ? void 0 : _d.kind) === "fence") {
    if (p.marker.fence === "code") return "code-block";
    if (p.marker.fence === "math") return "math-block";
    if (p.marker.fence === "comment") return "comment";
  }
  if (((_e = p.marker) == null ? void 0 : _e.kind) === "table-row") return "table";
  if (((_f = p.marker) == null ? void 0 : _f.kind) === "callout") return "callout";
  if (p.quote.depth > 0) return "blockquote";
  if (p.body.trim().length === 0 && !p.marker) return "unknown";
  return "paragraph";
}
function isCalloutHeaderLine2(text, tabSize) {
  var _a;
  return ((_a = parseLine2(text, tabSize).marker) == null ? void 0 : _a.kind) === "callout";
}
function isInsideCalloutContainer2(doc, lineNumber, depth, tabSize) {
  var _a;
  for (let i = lineNumber; i >= 1; i--) {
    const text = doc.line(i).text;
    const p = parseLine2(text, tabSize);
    if (p.quote.depth === 0 || p.quote.depth < depth) break;
    if (((_a = p.marker) == null ? void 0 : _a.kind) === "callout" || isCalloutHeaderLine2(text, tabSize)) return true;
  }
  return false;
}
function blockquoteContainerRange2(doc, lineNumber, depth, tabSize) {
  let startLine = lineNumber;
  for (let i = lineNumber - 1; i >= 1; i--) {
    const d = parseLine2(doc.line(i).text, tabSize).quote.depth;
    if (d === 0 || d < depth) break;
    startLine = i;
  }
  let endLine = lineNumber;
  for (let i = lineNumber + 1; i <= doc.lines; i++) {
    const d = parseLine2(doc.line(i).text, tabSize).quote.depth;
    if (d === 0 || d < depth) break;
    endLine = i;
  }
  return { startLine, endLine };
}
function getListItemSubtreeRange2(doc, lineNumber, tabSize) {
  const item = createLineMetaFromText2(doc.line(lineNumber).text, tabSize);
  let endLine = lineNumber;
  for (let i = lineNumber + 1; i <= doc.lines; i++) {
    const next = createLineMetaFromText2(doc.line(i).text, tabSize);
    if (next.isEmpty) continue;
    if (!listOwnsLine2(item, next)) break;
    endLine = i;
  }
  return { startLine: lineNumber, endLine };
}
var blockDetectionCache2 = /* @__PURE__ */ new WeakMap();
var LINE_MAP_EAGER_MAX2 = 3e4;
var YAML_FENCE_RE2 = /^-{3}\s*$/;
var yamlEndCache2 = /* @__PURE__ */ new WeakMap();
function frontmatterEndLine2(doc) {
  const cached = yamlEndCache2.get(doc);
  if (cached !== void 0) return cached;
  let endLine = 0;
  if (doc.lines >= 2 && YAML_FENCE_RE2.test(doc.line(1).text)) {
    for (let i = 2; i <= doc.lines; i++) {
      if (YAML_FENCE_RE2.test(doc.line(i).text)) {
        endLine = i;
        break;
      }
    }
  }
  yamlEndCache2.set(doc, endLine);
  return endLine;
}
function inheritFrontmatterEnd2(derived, from) {
  yamlEndCache2.set(derived, frontmatterEndLine2(from));
}
function inYamlFrontmatter2(doc, lineNumber) {
  const endLine = frontmatterEndLine2(doc);
  return endLine > 0 && lineNumber >= 1 && lineNumber <= endLine;
}
function detectBlockUncached2(doc, lineNumber, tabSize) {
  if (lineNumber < 1 || lineNumber > doc.lines) {
    return null;
  }
  if (inYamlFrontmatter2(doc, lineNumber)) {
    return null;
  }
  const fenced = findFencedBlock2(doc, lineNumber);
  if (fenced) {
    return {
      type: fenced.type,
      lines: { startLine: fenced.range.startLine, endLine: fenced.range.endLine }
    };
  }
  const lineText = doc.line(lineNumber).text;
  let blockType = detectBlockType2(lineText, tabSize);
  if (blockType === "unknown") {
    return null;
  }
  let startLine = lineNumber;
  let endLine = lineNumber;
  if (blockType === "list-item") {
    let lineMap = peekCachedLineMap2(doc, { tabSize });
    if (!lineMap && doc.lines <= LINE_MAP_EAGER_MAX2) {
      lineMap = getLineMap2(doc, { tabSize });
    }
    const lineMeta = lineMap ? getLineMetaAt2(lineMap, lineNumber) : null;
    const subtreeEndLine = (lineMeta == null ? void 0 : lineMeta.isList) && lineMap ? lineMap.listSubtreeEndLine[lineNumber] : 0;
    if (subtreeEndLine >= lineNumber) {
      endLine = subtreeEndLine;
    } else {
      endLine = getListItemSubtreeRange2(doc, lineNumber, tabSize).endLine;
    }
  }
  if (blockType === "blockquote" || blockType === "callout") {
    const quoteDepth = parseLine2(lineText, tabSize).quote.depth;
    const inCallout = blockType === "callout" || isInsideCalloutContainer2(doc, lineNumber, quoteDepth, tabSize);
    if (inCallout) {
      const range = blockquoteContainerRange2(doc, lineNumber, quoteDepth, tabSize);
      startLine = range.startLine;
      endLine = range.endLine;
      blockType = "callout";
    } else {
      startLine = lineNumber;
      endLine = lineNumber;
      blockType = "blockquote";
    }
  }
  if (blockType === "table") {
    for (let i = lineNumber - 1; i >= 1; i--) {
      if (isTableLine2(doc.line(i).text)) startLine = i;
      else break;
    }
    for (let i = lineNumber + 1; i <= doc.lines; i++) {
      if (isTableLine2(doc.line(i).text)) endLine = i;
      else break;
    }
  }
  return {
    type: blockType,
    lines: { startLine, endLine }
  };
}
function detectBlock2(doc, lineNumber, options) {
  var _a;
  const tabSize = options.tabSize;
  let cacheByTabSize = blockDetectionCache2.get(doc);
  if (!cacheByTabSize) {
    cacheByTabSize = /* @__PURE__ */ new Map();
    blockDetectionCache2.set(doc, cacheByTabSize);
  }
  let perDocCache = cacheByTabSize.get(tabSize);
  if (!perDocCache) {
    perDocCache = /* @__PURE__ */ new Map();
    cacheByTabSize.set(tabSize, perDocCache);
  }
  if (perDocCache.has(lineNumber)) {
    return (_a = perDocCache.get(lineNumber)) != null ? _a : null;
  }
  const block = detectBlockUncached2(doc, lineNumber, tabSize);
  perDocCache.set(lineNumber, block);
  return block;
}
var STANDALONE_TYPES = [
  "blockquote",
  "callout",
  "table"
  /* Table */
];
var BLOCK_ID_LINE = /^\^([a-zA-Z0-9-]+)\s*$/;
var BLOCK_ID_SUFFIX = /(?:^|\s)\^([a-zA-Z0-9-]+)$/;
function planBlockLinkAnchor(doc, block, options) {
  var _a, _b, _c, _d;
  let endLineNumber = block.lines.endLine;
  if (block.type === "blockquote") {
    endLineNumber = blockquoteContainerRange2(doc, block.lines.startLine, 1, options.tabSize).endLine;
  }
  const endLine = doc.line(endLineNumber);
  const needsBlankLine22 = STANDALONE_TYPES.includes(block.type);
  const standalone = needsBlankLine22 || block.type === "code-block";
  let followingLine = endLineNumber + 1;
  while (standalone && followingLine <= doc.lines && !doc.line(followingLine).text.trim()) followingLine += 1;
  const existingId = standalone ? (_b = (_a = (followingLine <= doc.lines ? doc.line(followingLine).text : "").match(BLOCK_ID_LINE)) == null ? void 0 : _a[1]) != null ? _b : null : (_d = (_c = endLine.text.match(BLOCK_ID_SUFFIX)) == null ? void 0 : _c[1]) != null ? _d : null;
  const prefix = needsBlankLine22 ? "\n\n" : standalone ? "\n" : " ";
  const suffix = needsBlankLine22 && followingLine === endLineNumber + 1 && followingLine <= doc.lines ? "\n" : "";
  return { existingId, insertion: { from: endLine.to, prefix, suffix } };
}
function planConvert(params) {
  const span = params.block ? convertedLines(params.doc, params.block) : params.lines;
  if (!span) return [];
  return planConvertLines(params.doc, span.startLine, span.endLine, params.to);
}
function convertedLines(doc, block) {
  const { startLine, endLine } = block.lines;
  const quoted = (line) => /^\s*>/.test(doc.line(line).text);
  if (block.type !== "list-item" || quoted(startLine)) return block.lines;
  let end = startLine;
  for (let line = startLine + 1; line <= endLine && !quoted(line); line++) {
    if (doc.line(line).text.trim().length > 0) end = line;
  }
  return { startLine, endLine: end };
}
function resolveBlockTemplate(to) {
  if ("template" in to) return to;
  switch (to.type) {
    case "paragraph":
      return { template: "${content}" };
    case "heading":
      return { template: `${"#".repeat(to.level)} \${content}` };
    case "list-item":
      return {
        template: "${content}",
        linePrefix: to.markerType === "ordered" ? "${ordinal}. " : to.markerType === "task" ? "- [ ] " : "- "
      };
    case "blockquote":
      return { template: "${content}", linePrefix: "> " };
    case "code-block":
      return { template: "```\n${content}\n```" };
    case "math-block":
      return { template: "$$\n${content}\n$$" };
    case "comment":
      return { template: "%%\n${content}\n%%" };
  }
}
function unwrapBlock(doc, startLine, endLine) {
  const fenced = readFencedContent(doc, startLine, endLine);
  if (fenced) {
    return { lines: fenced.contentLines.map(splitIndent) };
  }
  const startText = doc.line(startLine).text;
  const calloutMatch = startText.match(/^(\s*>\s*)\[!([a-zA-Z0-9_-]+)\]([-+]?)\s*(.*)$/);
  if (calloutMatch) {
    const quotePrefix = calloutMatch[1];
    const calloutType = calloutMatch[2];
    const fold = calloutMatch[3];
    const title = calloutMatch[4].trim();
    const lines2 = [];
    if (title.length > 0) {
      lines2.push(splitIndent(title));
    }
    for (let i = startLine + 1; i <= endLine; i++) {
      const lineText = doc.line(i).text;
      const stripped = lineText.replace(/^(\s*>\s?)/, "");
      lines2.push(splitIndent(stripped));
    }
    return {
      lines: lines2,
      callout: { quotePrefix, calloutType, fold, rawHeader: startText }
    };
  }
  const lines = Array.from({ length: endLine - startLine + 1 }, (_, i) => stripPrefix(doc.line(startLine + i).text));
  return { lines };
}
function planConvertLines(doc, startLine, endLine, to) {
  const extracted = unwrapBlock(doc, startLine, endLine);
  const targetCallout = "template" in to ? to.template.match(/^(\s*>\s*)\[!([a-zA-Z0-9_-]+)/) : null;
  if (extracted.callout && targetCallout) {
    const newType = targetCallout[2];
    if (extracted.callout.calloutType.toLowerCase() === newType.toLowerCase()) return [];
    const startText = extracted.callout.rawHeader;
    const fold = extracted.callout.fold;
    const updated = startText.replace(/^(\s*>\s*)\[![^\]]+\][-+]?/, `$1[!${newType}]${fold}`);
    return [{ from: doc.line(startLine).from, to: doc.line(startLine).to, insert: updated }];
  }
  const fenced = readFencedContent(doc, startLine, endLine);
  if (!("template" in to)) {
    if (to.type === "code-block" && (fenced == null ? void 0 : fenced.type) === "code-block") return [];
    if (to.type === "math-block" && (fenced == null ? void 0 : fenced.type) === "math-block") return [];
    if (to.type === "comment" && (fenced == null ? void 0 : fenced.type) === "comment") return [];
  }
  const target = resolveBlockTemplate(to);
  const from = doc.line(startLine).from;
  const toPos = doc.line(endLine).to;
  const formatted = formatBlockContent2(extracted.lines, target);
  if (formatted === doc.sliceString(from, toPos)) return [];
  return [{ from, to: toPos, insert: formatted }];
}
function formatBlockContent2(contentLines, target) {
  var _a;
  const formattedLines = contentLines.map((line, index) => {
    if (!target.linePrefix) return `${line.indentRaw}${line.body}`;
    const prefix = target.linePrefix.replace("${ordinal}", String(index + 1));
    return `${line.indentRaw}${prefix}${line.body}`;
  });
  const content = formattedLines.join("\n");
  const vars = (_a = target.variables) != null ? _a : {};
  return target.template.replace(
    /\$\{([a-zA-Z0-9_-]+)\}/g,
    (_, key) => {
      var _a2;
      return key === "content" ? content : (_a2 = vars[key]) != null ? _a2 : "";
    }
  );
}
var DELIMITED_TYPES = [
  { type: "math-block", marker: "$$" },
  { type: "comment", marker: "%%" }
];
function readFencedContent(doc, startLine, endLine) {
  const startText = doc.line(startLine).text;
  const endText = doc.line(endLine).text;
  if (isCodeFenceLine2(startText) && startLine < endLine && isCodeFenceLine2(endText)) {
    return { type: "code-block", contentLines: innerLines(doc, startLine, endLine) };
  }
  for (const { type, marker } of DELIMITED_TYPES) {
    if (!startText.trimStart().startsWith(marker)) continue;
    if (startLine === endLine) {
      const content = singleLineFenceBody(startText, marker);
      return content !== null ? { type, contentLines: [content] } : null;
    }
    if (startLine < endLine && endText.trimStart().startsWith(marker)) {
      return { type, contentLines: innerLines(doc, startLine, endLine) };
    }
  }
  return null;
}
function innerLines(doc, startLine, endLine) {
  const out = [];
  for (let n = startLine + 1; n < endLine; n++) out.push(doc.line(n).text);
  return out;
}
function stripPrefix(text) {
  var _a;
  const quoteMatch = text.match(/^(\s*>\s?)*/);
  const withoutQuote = text.slice((_a = quoteMatch == null ? void 0 : quoteMatch[0].length) != null ? _a : 0);
  const { indentRaw, body } = splitIndent(withoutQuote);
  let rest = body.replace(/^#{1,6}\s+/, "");
  const calloutMatch = rest.match(/^\[![^\]]+\]\s*/);
  if (calloutMatch) rest = rest.slice(calloutMatch[0].length);
  const listMatch = rest.match(/^((?:[-*+]\s\[[ xX]\]\s+)|(?:[-*+]\s+)|(?:\d+[.)]\s+))/);
  if (listMatch) rest = rest.slice(listMatch[0].length);
  return { indentRaw, body: rest };
}
function splitIndent(text) {
  var _a;
  const m = text.match(/^(\s*)/);
  const indentRaw = (_a = m == null ? void 0 : m[0]) != null ? _a : "";
  return { indentRaw, body: text.slice(indentRaw.length) };
}
var ATOMIC_INTERIOR2 = /* @__PURE__ */ new Map([
  ["code-block", "inside_code_block"],
  ["math-block", "inside_math_block"],
  ["comment", "inside_comment_block"],
  ["table", "inside_table"]
]);
function canonicalSeam2(doc, line, options) {
  const { lineMap } = options;
  const seam = Math.max(1, Math.min(doc.lines + 1, line));
  if (seam <= frontmatterEndLine2(doc)) return seam;
  if (seam <= doc.lines && lineMap.lineMeta[seam].isEmpty && seam > 1) {
    const above = lineMap.prevNonEmpty[seam - 1];
    const block = above > 0 ? detectBlock2(doc, above, { tabSize: lineMap.tabSize }) : null;
    if (block && ATOMIC_INTERIOR2.has(block.type) && block.lines.endLine >= seam) return seam;
  }
  const next = seam <= doc.lines ? lineMap.nextNonEmpty[seam] : 0;
  return next > 0 ? next : doc.lines + 1;
}
function gapAt2(doc, line, options) {
  const seam = canonicalSeam2(doc, line, options);
  const frontmatterEnd = frontmatterEndLine2(doc);
  if (seam <= frontmatterEnd) {
    return { type: "interior", reason: "inside_frontmatter", region: { startLine: 1, endLine: frontmatterEnd } };
  }
  const aboveLine = seam > 1 ? options.lineMap.prevNonEmpty[seam - 1] : 0;
  const above = aboveLine > frontmatterEnd ? blockAt2(doc, aboveLine, options) : null;
  const below = seam <= doc.lines ? blockAt2(doc, seam, options) : null;
  for (const block of [above, below]) {
    const reason = block && ATOMIC_INTERIOR2.get(block.type);
    if (reason && block.lines.startLine < seam && block.lines.endLine >= seam) {
      return { type: "interior", reason, region: block.lines };
    }
  }
  return { type: "gap", gap: { seam, above, below, blankLines: above && below ? seam - aboveLine - 1 : 0 } };
}
function blockAt2(doc, line, options) {
  const block = detectBlock2(doc, line, options);
  if (!block) throw new Error(`md-dragger: no block at non-blank line ${line}`);
  return block;
}
var ADAPTABLE_BLOCKS2 = /* @__PURE__ */ new Set([
  "paragraph",
  "heading",
  "list-item",
  "blockquote"
  /* Blockquote */
]);
function itemText2(line, tabSize) {
  var _a, _b, _c;
  const parsed = parseLine2(line, tabSize);
  if (((_a = parsed.marker) == null ? void 0 : _a.kind) === "heading") return parsed.body;
  return `${(_c = (_b = parsed.marker) == null ? void 0 : _b.text) != null ? _c : ""}${parsed.body}`;
}
function convertsToItems2(payload, tabSize) {
  return payload.blocks.every((block) => block.type !== "list-item" && ADAPTABLE_BLOCKS2.has(block.type)) && payload.content.split("\n").some((line) => itemText2(line, tabSize).trim().length > 0);
}
function listConversion2(payload, gap, parent, options) {
  var _a, _b;
  const { lineMap, tabSize } = options;
  if (!convertsToItems2(payload, tabSize)) return null;
  const { lineMeta } = lineMap;
  const aboveLine = gap.above ? lineMap.prevNonEmpty[gap.seam - 1] : 0;
  const between = aboveLine > 0 && gap.below !== null && gap.blankLines === 0;
  if (between && lineMeta[aboveLine].quoteDepth > 0 && lineMeta[gap.seam].quoteDepth > 0) return null;
  let head = null;
  if ((parent == null ? void 0 : parent.type) === "list-item") {
    const parentLine = parent.lines.startLine;
    const child = (line) => {
      const item = line > 0 ? listItemContaining2(lineMap, line, parentLine) : null;
      return item !== null && lineMeta[item].quoteDepth === 0 ? item : null;
    };
    const below = gap.below !== null && child(gap.seam) === gap.seam ? gap.seam : null;
    head = (_b = (_a = child(aboveLine)) != null ? _a : below) != null ? _b : parentLine;
  } else if (aboveLine > 0 && gap.below) {
    const item = listItemContaining2(lineMap, aboveLine, 0);
    const inSubtree = item !== null && lineMap.listSubtreeEndLine[item] >= gap.seam;
    const intoList = between && lineMeta[gap.seam].isList && lineMeta[gap.seam].quoteDepth === 0;
    if (inSubtree || intoList) head = item;
  }
  if (head === null || lineMeta[head].quoteDepth > 0) return null;
  const { marker } = parseLine2(lineMap.doc.line(head).text, tabSize);
  if ((marker == null ? void 0 : marker.kind) !== "list") throw new Error(`md-dragger: list line ${head} has no list marker`);
  if (marker.markerType === "ordered") return "${ordinal}. ";
  const bullet = marker.text.trimStart()[0];
  return marker.markerType === "task" ? `${bullet} [ ] ` : `${bullet} `;
}
function canDropAt2(payload, gap, options) {
  if (!gap.above || !gap.below) return { allowDrop: true };
  const { lineMap, tabSize, sourceDoc } = options;
  const { blocks } = payload;
  const aboveLine = gap.seam - gap.blankLines - 1;
  const quoteDepth = (block) => parseLine2(sourceDoc.line(block.lines.startLine).text, tabSize).quote.depth;
  const item = listItemContaining2(lineMap, aboveLine, 0);
  if (item !== null && lineMap.lineMeta[item].quoteDepth === 0 && lineMap.listSubtreeEndLine[item] >= gap.seam && !blocks.every((block) => block.type === "list-item" && quoteDepth(block) === 0) && listConversion2(payload, gap, null, { lineMap, tabSize }) === null) {
    return {
      allowDrop: false,
      rejectReason: "inside_list",
      region: { startLine: item, endLine: lineMap.listSubtreeEndLine[item] }
    };
  }
  const depth = lineMap.lineMeta[aboveLine].quoteDepth;
  if (gap.blankLines === 0 && depth > 0 && lineMap.lineMeta[gap.seam].quoteDepth > 0) {
    const joinsRun = gap.above.type === "blockquote" && gap.below.type === "blockquote" && lineMap.lineMeta[gap.seam].quoteDepth === depth && !calloutCovers2(lineMap.doc, aboveLine, gap.seam, { lineMap, tabSize }) && !payload.content.split("\n").some((line) => line.trim().length === 0) && blocks.every((block) => block.type === "blockquote" && quoteDepth(block) === depth);
    if (!joinsRun) {
      return { allowDrop: false, rejectReason: "inside_quote_run", region: quoteRunAt2(lineMap, aboveLine) };
    }
  }
  return { allowDrop: true };
}
function isNestedBlock2(doc, block, options) {
  const start = block.lines.startLine;
  if (start > 1 && calloutCovers2(doc, start - 1, start, options)) return true;
  const { lineMeta } = options.lineMap;
  const item = listItemContaining2(options.lineMap, start, 0);
  return item !== null && (block.type !== "list-item" || lineMeta[item].quoteDepth !== lineMeta[start].quoteDepth);
}
function calloutCovers2(doc, top, bottom, options) {
  const { lineMeta } = options.lineMap;
  for (let line = top; line >= 1 && lineMeta[line].quoteDepth > 0; line--) {
    if (!lineMeta[line].isCallout) continue;
    const callout = detectBlock2(doc, line, options);
    if ((callout == null ? void 0 : callout.type) === "callout" && callout.lines.endLine >= bottom) return true;
  }
  return false;
}
var CLOSED2 = /* @__PURE__ */ new Set([
  "heading",
  "hr",
  "code-block",
  "math-block",
  "table"
  /* Table */
]);
function needsBlankLine2(upper, lower) {
  if (lower.type === "table") return true;
  if (upper.type === lower.type) {
    switch (upper.type) {
      // A list child line followed by a root line would be a lazy continuation.
      case "paragraph":
        return upper.line.indent.width !== lower.line.indent.width;
      // A quote or list line of another quote depth would lazily continue the upper one or merge into its quote.
      case "blockquote":
      case "list-item":
        return upper.line.quote.depth !== lower.line.quote.depth;
    }
  }
  if (CLOSED2.has(upper.type)) return false;
  switch (lower.type) {
    case "heading":
    case "code-block":
    case "math-block":
      return false;
    case "list-item": {
      const marker = lower.line.marker;
      if ((marker == null ? void 0 : marker.kind) !== "list") return false;
      if (marker.markerType !== "task" && lower.line.body.trim().length === 0) return true;
      return marker.markerType === "ordered" && Number.parseInt(marker.text, 10) !== 1;
    }
    // Under a quoted line (a quote, a callout, or a list item inside one) the two would merge into one quote.
    case "blockquote":
    case "callout":
      return upper.line.quote.depth > 0;
    default:
      return true;
  }
}
function isStandalone2(doc, block, options) {
  const { startLine, endLine } = block.lines;
  if (block.type === "paragraph" || block.type === "blockquote") {
    const run = runLines2(doc, startLine, { lineMap: options.lineMap, tabSize: options.lineMap.tabSize });
    return run.startLine === startLine && run.endLine === endLine;
  }
  const { lineMeta } = options.lineMap;
  const above = startLine - 1 <= frontmatterEndLine2(doc) || lineMeta[startLine - 1].isEmpty;
  const below = endLine >= doc.lines || lineMeta[endLine + 1].isEmpty;
  return above && below;
}
function runLines2(doc, line, options) {
  const own = runKind2(doc, line, options);
  const frontmatterEnd = frontmatterEndLine2(doc);
  const joins = (other) => other > frontmatterEnd && other <= doc.lines && !options.lineMap.lineMeta[other].isEmpty && runKind2(doc, other, options) === own;
  let startLine = line;
  while (joins(startLine - 1)) startLine--;
  let endLine = line;
  while (joins(endLine + 1)) endLine++;
  return { startLine, endLine };
}
function facingAt2(doc, line, options) {
  return { type: blockAt2(doc, line, options).type, line: parseLine2(doc.line(line).text, options.tabSize) };
}
function runKind2(doc, line, options) {
  var _a;
  const { lineMap } = options;
  const item = listItemContaining2(lineMap, line, 0);
  if (item !== null) return lineMap.lineMeta[item].quoteDepth === 0 ? "list" : null;
  const type = (_a = detectBlock2(doc, line, options)) == null ? void 0 : _a.type;
  if (type === "paragraph") return `paragraph@${lineMap.lineMeta[line].indentWidth}`;
  if (type === "blockquote") return `quote@${lineMap.lineMeta[line].quoteDepth}`;
  return null;
}
function isLinePayloadEnd2(end) {
  const line = end.selected === "paragraph" || end.selected === "blockquote";
  return line && end.run !== null && end.run !== "list" && !end.standalone;
}
function insertIntoGap2(doc, gap, payload, options) {
  const { lineMap, tabSize } = options;
  const { text } = payload;
  const textLines = text.split("\n");
  const ends = {
    top: { ...payload.first, facing: { type: payload.first.type, line: parseLine2(textLines[0], tabSize) } },
    bottom: {
      ...payload.last,
      facing: { type: payload.last.type, line: parseLine2(textLines[textLines.length - 1], tabSize) }
    }
  };
  const aboveLine = gap.above ? lineMap.prevNonEmpty[gap.seam - 1] : 0;
  const edge = gap.above === null || gap.below === null;
  const spacing = (side, block, line) => {
    if (options.zone === (side === "top" ? "joinAbove" : "joinBelow")) return 0;
    const s = sideSpacing2(
      doc,
      gap,
      side,
      { block, line, facing: facingAt2(doc, line, options) },
      ends[side],
      options
    );
    return s !== null && options.zone === "apart" && edge && isLinePayloadEnd2(ends[side]) ? Math.max(s, 1) : s;
  };
  if (gap.above && gap.below) {
    const k = gap.blankLines;
    const awayFromJoin = (s) => s === null ? k : Math.max(s, k);
    const sBot = options.zone === "joinAbove" ? awayFromJoin(spacing("bottom", gap.below, gap.seam)) : spacing("bottom", gap.below, gap.seam);
    const head = ends.top.facing.line;
    const joinsRunBelow = sBot === 0 && continuesOrderedRun2(head, facingAt2(doc, gap.seam, options).line) && textLines.every((line) => continuesOrderedRun2(head, parseLine2(line, tabSize)));
    if (joinsRunBelow) ends.top.facing = asRunHead2(ends.top.facing);
    const sTop = options.zone === "joinBelow" ? awayFromJoin(spacing("top", gap.above, aboveLine)) : spacing("top", gap.above, aboveLine);
    const pointer = Math.max(0, Math.min(k, options.line - aboveLine - 1));
    const x = options.zone === "apart" && k >= 2 ? Math.max(1, Math.min(k - 1, pointer)) : pointer;
    const kept = sTop !== null ? Math.min(sTop, k) : sBot !== null ? Math.max(k - Math.min(sBot, k), Math.min(1, k)) : x;
    const top = sTop != null ? sTop : Math.max(kept, 1);
    const bottom = sBot != null ? sBot : Math.max(k - kept, 1);
    if (top + bottom < k) {
      throw new Error(`md-dragger: ${top} + ${bottom} blank lines cannot hold a gap of ${k}`);
    }
    const at = doc.line(aboveLine + 1 + kept).from;
    return insertAt2(at, `${"\n".repeat(top - kept)}${text}
${"\n".repeat(bottom - (k - kept))}`);
  }
  const edgeSpacing = (side, block, line) => {
    const s = spacing(side, block, line);
    if (s === null) throw new Error(`md-dragger: the ${side} side of an edge has no blank lines to take`);
    return s;
  };
  if (gap.below) {
    return insertAt2(doc.line(gap.seam).from, `${text}
${"\n".repeat(edgeSpacing("bottom", gap.below, gap.seam))}`);
  }
  if (gap.above) {
    return insertAt2(doc.line(aboveLine).to, `
${"\n".repeat(edgeSpacing("top", gap.above, aboveLine))}${text}`);
  }
  if (doc.length === 0) return insertAt2(0, text);
  const frontmatterEnd = frontmatterEndLine2(doc);
  if (frontmatterEnd === doc.lines) return insertAt2(doc.length, `
${text}`);
  return insertAt2(doc.line(frontmatterEnd + 1).from, `${text}
`);
}
function insertAt2(pos, insert) {
  return { from: pos, to: pos, insert };
}
function sideSpacing2(doc, gap, side, neighbour, end, options) {
  var _a, _b;
  const { lineMap } = options;
  const interior = gap.above !== null && gap.below !== null;
  const k = interior ? gap.blankLines : 0;
  const upper = side === "top" ? neighbour.facing : end.facing;
  const lower = side === "top" ? end.facing : neighbour.facing;
  const neighbourRun = runKind2(doc, neighbour.line, options);
  if (end.run === "list" && neighbourRun === "list") {
    const parentLine = (_b = (_a = options.parent) == null ? void 0 : _a.lines.startLine) != null ? _b : 0;
    const otherLine = side === "top" ? gap.seam : gap.seam - gap.blankLines - 1;
    const both = interior && listItemOutsideQuote2(lineMap, otherLine, parentLine) !== null;
    const item = listItemOutsideQuote2(lineMap, neighbour.line, parentLine);
    if (item === null && !(side === "top" && options.parent && !both) && k > 0) return null;
    const spacing = item !== null && !both ? listJoinSpacing2(lineMap, item, side, parentLine) : side === "top" && options.parent && !both ? 0 : k;
    const adopts = side === "bottom" && upper.type === "list-item" && upper.line.quote.depth === 0 && lower.type === "paragraph";
    const lead = ({ line: { quote } }) => indentWidth2(quote.prefix.slice(0, quote.prefix.length - quote.prefix.trimStart().length), options.tabSize);
    const joinsQuote = upper.line.quote.depth > 0 && lower.line.quote.depth > 0 && lead(lower) >= lead(upper) && !options.fromQuote(neighbour.line);
    return spacing === 0 && (joinsQuote || !adopts && needsBlankLine2(upper, lower)) ? 1 : spacing;
  }
  if (interior && k === 0 && lineMap.lineMeta[gap.seam - 1].quoteDepth > 0 && lineMap.lineMeta[gap.seam].quoteDepth > 0) {
    return 0;
  }
  if (k > 0) return null;
  if (upper.line.quote.depth > 0 && lower.line.quote.depth > 0 && !options.fromQuote(neighbour.line)) return 1;
  if (end.standalone || needsBlankLine2(upper, lower)) return 1;
  const sameKind = end.run !== null && end.run !== "list" && end.run === neighbourRun;
  return sameKind && options.standalone(neighbour.block) ? 1 : 0;
}
function listJoinSpacing2(lineMap, item, side, parentLine) {
  if (side === "top") {
    const previous = lineMap.prevNonEmpty[item - 1];
    return previous > 0 && listItemOutsideQuote2(lineMap, previous, parentLine) !== null ? item - previous - 1 : 0;
  }
  const end = lineMap.listSubtreeEndLine[item];
  const next = lineMap.nextNonEmpty[end + 1];
  return next > 0 && listItemOutsideQuote2(lineMap, next, parentLine) === next ? next - end - 1 : 0;
}
function listItemOutsideQuote2(lineMap, line, parentLine) {
  const outermost = listItemContaining2(lineMap, line, 0);
  if (outermost === null || lineMap.lineMeta[outermost].quoteDepth > 0) return null;
  return listItemContaining2(lineMap, line, parentLine);
}
function removeSegment2(doc, segment, options) {
  const { lineMap } = options;
  const { startLine, endLine } = segment;
  const line = (n) => doc.line(n);
  const aboveLine = startLine > 1 ? lineMap.prevNonEmpty[startLine - 1] : 0;
  const upper = aboveLine > frontmatterEndLine2(doc) ? aboveLine : 0;
  const lower = endLine < doc.lines ? lineMap.nextNonEmpty[endLine + 1] : 0;
  if (upper > 0 && lower > 0) {
    const blankAbove = startLine - upper - 1;
    const blankBelow = lower - endLine - 1;
    const lowerFacing = facingAt2(doc, lower, options);
    const inheritsHead = options.renumbers && continuesOrderedRun2(parseLine2(line(startLine).text, options.tabSize), lowerFacing.line);
    const upperFacing = facingAt2(doc, upper, options);
    const collapsed = collapsedBlankLines2(
      doc,
      {
        upper: upperFacing,
        lower: inheritsHead ? asRunHead2(lowerFacing) : lowerFacing,
        blankAbove,
        blankBelow,
        removed: segment
      },
      options
    );
    const blanks = Array.from({ length: lower - upper - 1 }, (_, i) => upper + 1 + i).filter(
      (n) => lineMap.lineMeta[n].isEmpty
    );
    const blankBetween = blanks.length > 0;
    const blankOutsideBlocks = blanks.some(
      (n) => options.blocks.every((block) => n < block.lines.startLine || n > block.lines.endLine)
    );
    const parse = (text) => parseLine2(text, options.tabSize);
    const startsOrderedList = (options.renumbers ? lowerFacing.line.body.trim().length === 0 && blankBetween : lowerFacing.line.indent.width <= upperFacing.line.indent.width) && startsListUnderList2(doc, upper, lowerFacing.line, parse);
    const startsBulletList = blankOutsideBlocks && startsEmptyBulletListUnderList2(doc, upper, lowerFacing.line, parse);
    const keepsApart = lowerFacing.line.quote.depth === 0 && (startsOrderedList || startsBulletList);
    const kept = collapsed === 0 && keepsApart ? 1 : collapsed;
    if (kept === 1 && blankAbove === 0 && blankBelow === 0) {
      return deleteRange2(line(startLine).from, line(endLine).to);
    }
    const keepBelow = kept === blankBelow;
    const from = keepBelow ? startLine - blankAbove : startLine;
    const to = keepBelow ? endLine : endLine + blankBelow;
    return deleteRange2(line(from).from, line(to + 1).from);
  }
  if (lower > 0) return deleteRange2(line(startLine).from, line(lower).from);
  if (upper > 0) {
    return endLine < doc.lines ? deleteRange2(line(upper + 1).from, line(endLine + 1).from) : deleteRange2(line(upper).to, doc.length);
  }
  if (endLine < doc.lines) return deleteRange2(line(startLine).from, line(endLine + 1).from);
  return startLine > 1 ? deleteRange2(line(startLine - 1).to, doc.length) : deleteRange2(0, doc.length);
}
function deleteRange2(from, to) {
  return { from, to, insert: "" };
}
function collapsedBlankLines2(doc, hole, options) {
  const { blankAbove, blankBelow, removed } = hole;
  const upper = removed.startLine - 1 - blankAbove;
  const lower = removed.endLine + 1 + blankBelow;
  const inList = runKind2(doc, upper, options) === "list" && runKind2(doc, lower, options) === "list";
  if (blankAbove !== blankBelow && inList) {
    const { lineMap } = options;
    const kind = listBoundary2(lineMap, upper, lower);
    const above = kind === listBoundary2(lineMap, upper, removed.startLine);
    const below = kind === listBoundary2(lineMap, removed.endLine, lower);
    if (above !== below) return above ? blankAbove : blankBelow;
  }
  if (blankAbove > 0 || blankBelow > 0) return Math.max(blankAbove, blankBelow);
  if (calloutCovers2(doc, upper, lower, options)) return 0;
  const quoted = hole.upper.line.quote.depth > 0 && hole.lower.line.quote.depth > 0;
  if (quoted && quoteRunAt2(options.lineMap, upper).endLine < lower) return 1;
  if (quoted && [hole.upper, hole.lower].some((f) => f.line.marker === null && f.line.body.trim().length === 0)) {
    return 0;
  }
  const ownParagraph = (line) => {
    var _a;
    return options.lineMap.lineMeta[line].indentWidth > hole.upper.line.indent.width && ((_a = detectBlock2(doc, line, options)) == null ? void 0 : _a.type) === "paragraph";
  };
  const removedLines = Array.from(
    { length: removed.endLine - removed.startLine + 1 },
    (_, i) => removed.startLine + i
  );
  if (hole.upper.type === "list-item" && [lower, ...removedLines].every(ownParagraph)) return 0;
  if (needsBlankLine2(hole.upper, hole.lower)) return 1;
  const run = runKind2(doc, upper, options);
  if (run === null || run === "list" || run !== runKind2(doc, lower, options)) return 0;
  for (let line = removed.startLine; line <= removed.endLine; line++) {
    if (options.lineMap.lineMeta[line].isEmpty || runKind2(doc, line, options) !== run) return 1;
  }
  return 0;
}
function listBoundary2(lineMap, upper, lower) {
  let item = lineMap.lineMeta[upper].isList ? upper : lineMap.prevListLine[upper];
  while (item > 0 && lineMap.listSubtreeEndLine[item] < lower) item = lineMap.listParentLine[item];
  return `${item}:${item === upper}`;
}
function continuesOrderedRun2(head, line) {
  const isOrdered = (p) => {
    var _a;
    return ((_a = p.marker) == null ? void 0 : _a.kind) === "list" && p.marker.markerType === "ordered";
  };
  return isOrdered(head) && isOrdered(line) && head.indent.width === line.indent.width && head.quote.depth === line.quote.depth;
}
function startsListUnderList2(doc, above, item, parse) {
  if (above < 1) return false;
  if (listMarkerType2(item) !== "ordered") return false;
  if (Number.parseInt(listMarkerText2(item), 10) === 1 && item.body.trim().length > 0) return false;
  if (!isListLine2(parse(doc.line(above).text))) return false;
  for (let n = above; n >= 1; n--) {
    const text = doc.line(n).text;
    if (text.trim().length === 0) continue;
    const line = parse(text);
    if (line.quote.depth !== item.quote.depth) return false;
    if (line.indent.width > item.indent.width) continue;
    return !continuesOrderedRun2(line, item);
  }
  return true;
}
function startsEmptyBulletListUnderList2(doc, above, item, parse) {
  if (listMarkerType2(item) !== "unordered" || item.body.trim().length > 0) return false;
  if (!isListLine2(parse(doc.line(above).text))) return false;
  for (let n = above; n >= 1; n--) {
    const text = doc.line(n).text;
    if (text.trim().length === 0) continue;
    const line = parse(text);
    if (line.quote.depth !== item.quote.depth) return true;
    if (line.indent.width > item.indent.width) continue;
    const type = listMarkerType2(line);
    return line.indent.width < item.indent.width || type !== "unordered" && type !== "task";
  }
  return true;
}
function asRunHead2(facing) {
  const { marker } = facing.line;
  if ((marker == null ? void 0 : marker.kind) !== "list") return facing;
  return { ...facing, line: { ...facing.line, marker: { ...marker, text: "1. " } } };
}
function getSourceListBase2(lines, parse, tabSize, byLead) {
  for (const line of lines) {
    const parsed = parse(line);
    if (isListLine2(parsed)) {
      const { prefix, depth } = parsed.quote;
      if (byLead && depth > 0) {
        const lead = prefix.slice(0, prefix.length - prefix.trimStart().length);
        return { indentWidth: indentWidth2(lead, tabSize), indentRaw: lead, quoteDepth: 0 };
      }
      return { indentWidth: parsed.indent.width, indentRaw: parsed.indent.raw, quoteDepth: depth };
    }
  }
  return null;
}
function relevelListText2(params) {
  const { sourceContent, parse, formatIndentFn, targetIndentWidth, tabSize, byLead } = params;
  const lines = sourceContent.split("\n");
  const sourceBase = getSourceListBase2(lines, parse, tabSize, byLead);
  if (!sourceBase) return sourceContent;
  const delta = targetIndentWidth - sourceBase.indentWidth;
  if (delta === 0) return sourceContent;
  return lines.map((line) => {
    if (line.trim().length === 0) return line;
    const parsed = parse(line);
    if (sourceBase.quoteDepth === 0 && parsed.quote.depth > 0) {
      const prefix = parsed.quote.prefix;
      const leadRaw = prefix.slice(0, prefix.length - prefix.trimStart().length);
      const leadWidth = indentWidth2(leadRaw, tabSize);
      if (leadWidth < sourceBase.indentWidth) return line;
      const newLead = formatIndentFn(sourceBase.indentRaw, Math.max(0, leadWidth + delta));
      return `${newLead}${line.slice(leadRaw.length)}`;
    }
    if (!isListLine2(parsed) && parsed.indent.width < sourceBase.indentWidth) return line;
    const newIndent = formatIndentFn(sourceBase.indentRaw, Math.max(0, parsed.indent.width + delta));
    return `${parsed.quote.prefix}${newIndent}${line.slice(parsed.quote.prefix.length + parsed.indent.raw.length)}`;
  }).join("\n");
}
function asListItems2(text, linePrefix, tabSize) {
  const lines = text.split("\n").map((line) => itemText2(line, tabSize)).filter((body) => body.trim().length > 0).map((body) => ({ indentRaw: "", body }));
  return formatBlockContent2(lines, { template: "${content}", linePrefix });
}
function insertTextForMove2(params) {
  var _a;
  const { blocks, sourceContent, starts, position, asItems, tabSize, indentUnit } = params;
  const parse = (line) => parseLine2(line, tabSize);
  const targetIndentWidth = dropIndentWidth2(position, { tabSize, indentUnit });
  const relevel = (text, width, byLead) => relevelListText2({
    sourceContent: text,
    parse,
    formatIndentFn: (sample, w) => formatIndent2(w, tabSize, sample),
    targetIndentWidth: width,
    tabSize,
    byLead
  });
  if (asItems) return relevel(asListItems2(sourceContent, asItems, tabSize), targetIndentWidth, false);
  const parent = ((_a = position.parent) == null ? void 0 : _a.type) === "list-item" ? position.parent : null;
  const depth = (line) => parseLine2(line, tabSize).quote.depth;
  const parentDepth = parent ? depth(position.doc.line(parent.lines.startLine).text) : 0;
  const outer = (line) => {
    var _a2;
    return ((_a2 = parseLine2(line, tabSize).quote.prefix.match(/\s*> ?/g)) != null ? _a2 : []).slice(0, parentDepth).join("");
  };
  const nest = (text) => {
    const first = text.split("\n", 1)[0];
    if (depth(first) < parentDepth) return text;
    const own = first.slice(outer(first).length);
    const indent = formatIndent2(
      targetIndentWidth - indentWidth2(own.slice(0, own.length - own.trimStart().length), tabSize),
      tabSize
    );
    return text.split("\n").map((line) => {
      if (line.trim().length === 0 || depth(line) < parentDepth) return line;
      const prefix = outer(line);
      return prefix + indent + line.slice(prefix.length);
    }).join("\n");
  };
  const land = (block, text) => {
    if (block.type !== "list-item") return nest(text);
    if (parent && depth(text.split("\n", 1)[0]) === parentDepth) return relevel(text, targetIndentWidth, false);
    return nest(relevel(relevel(text, 0, true), 0, false));
  };
  const ends = [...starts.slice(1), sourceContent.length];
  return blocks.map((block, i) => land(block, sourceContent.slice(starts[i], ends[i]))).join("");
}
function reject2(reason) {
  return { type: "reject", reason };
}
function isReject2(value) {
  return typeof value === "object" && value !== null && value.type === "reject";
}
function normalizeLineRange2(docLines, startLine, endLine) {
  if (docLines <= 0) {
    return { startLine: 1, endLine: 1 };
  }
  const safeStart = Math.max(1, Math.min(docLines, Math.min(startLine, endLine)));
  const safeEnd = Math.max(1, Math.min(docLines, Math.max(startLine, endLine)));
  return { startLine: safeStart, endLine: safeEnd };
}
function mergeLineRanges2(docLines, ranges) {
  const normalized = ranges.map((range) => normalizeLineRange2(docLines, range.startLine, range.endLine)).sort((a, b) => a.startLine - b.startLine || a.endLine - b.endLine);
  const merged = [];
  for (const range of normalized) {
    const last = merged[merged.length - 1];
    if (!last || range.startLine > last.endLine + 1) {
      merged.push({ ...range });
      continue;
    }
    if (range.endLine > last.endLine) {
      last.endLine = range.endLine;
    }
  }
  return merged;
}
function isLineNumberInRanges2(line, ranges) {
  for (const range of ranges) {
    if (line >= range.startLine && line <= range.endLine) return true;
  }
  return false;
}
function selfDrop2(params) {
  var _a, _b, _c;
  const { doc, blocks, segments, targetLineNumber, lineMap, position, tabSize, indentUnit } = params;
  const parse = params.parseLineWithQuote;
  const sourceBlock = blocks[0];
  if (!sourceBlock) {
    return { inSelfRange: false, allowInPlaceIndentChange: false, rejectReason: "self_range_blocked" };
  }
  const effectiveSourceRange = {
    startLine: segments[0].startLine,
    endLine: segments[segments.length - 1].endLine
  };
  const seamAfterSelf = canonicalSeam2(doc, effectiveSourceRange.endLine + 1, { lineMap });
  const inSelectedRange = isLineNumberInRanges2(targetLineNumber, segments);
  const inSelfRange = inSelectedRange || targetLineNumber === seamAfterSelf;
  if (!inSelfRange) {
    return { inSelfRange: false, allowInPlaceIndentChange: false };
  }
  if (!position) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const targetIndentWidth = dropIndentWidth2(position, { tabSize, indentUnit });
  const hasListIntent = ((_a = position.parent) == null ? void 0 : _a.type) === "list-item" || sourceBlock.type === "list-item";
  if (!hasListIntent) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  if (!blocks.every(
    (block) => block.type === "list-item"
    /* ListItem */
  )) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const sourceLineNumber = effectiveSourceRange.startLine;
  const sourceLineMeta = getLineMetaAt2(lineMap, sourceLineNumber);
  if (sourceLineMeta && !sourceLineMeta.isList) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const sourceParsed = parse(doc.line(sourceLineNumber).text);
  if (!isListLine2(sourceParsed)) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked"
    };
  }
  const sourceIndent = sourceParsed.indent.width;
  const isAfterSelf = targetLineNumber === seamAfterSelf;
  const isSameLine = targetLineNumber === effectiveSourceRange.startLine;
  if (isSameLine && segments.length === 1 && targetIndentWidth > sourceIndent && ((_b = getLineMetaAt2(lineMap, sourceLineNumber - 1)) == null ? void 0 : _b.isEmpty)) {
    return { inSelfRange: false, allowInPlaceIndentChange: false };
  }
  if (isAfterSelf && position.parent && isLineNumberInRanges2(position.parent.lines.startLine, segments) && targetIndentWidth > sourceIndent) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_embedding",
      targetIndentWidth
    };
  }
  const allowInPlaceIndentChange = isAfterSelf && targetIndentWidth !== sourceIndent || isSameLine && targetIndentWidth !== sourceIndent || !isAfterSelf && targetIndentWidth < sourceIndent;
  const parentMeta = ((_c = position.parent) == null ? void 0 : _c.type) === "list-item" ? getLineMetaAt2(lineMap, position.parent.lines.startLine) : null;
  const nests = !parentMeta || segments.length === 1 || segments.every((s) => nestsInPlace2(doc, lineMap, parse, s, targetIndentWidth, parentMeta.quoteDepth, tabSize));
  if (!allowInPlaceIndentChange || !nests) {
    return {
      inSelfRange: true,
      allowInPlaceIndentChange: false,
      rejectReason: "self_range_blocked",
      targetIndentWidth
    };
  }
  return {
    inSelfRange: true,
    allowInPlaceIndentChange: true,
    targetIndentWidth
  };
}
function nestsInPlace2(doc, lineMap, parse, segment, width, depth, tabSize) {
  const above = lineMap.prevNonEmpty[segment.startLine - 1];
  if (above === 0 || depth > 0 && above !== segment.startLine - 1) return false;
  const content = (line) => {
    const parsed = parse(doc.line(line).text);
    let column = parsed.indent.width;
    for (const ch of listMarkerText2(parsed).replace(/\[[ xX]\]\s+$/, "")) {
      column += ch === "	" ? tabSize - column % tabSize : 1;
    }
    return column;
  };
  let item = lineMap.lineMeta[above].isList ? above : lineMap.prevListLine[above];
  while (item > 0 && (lineMap.listSubtreeEndLine[item] < above || lineMap.lineMeta[item].quoteDepth !== depth || content(item) > width)) {
    item = lineMap.listParentLine[item];
  }
  return item > 0 && width < content(item) + 4;
}
function blockKey2(block) {
  return `${block.lines.startLine}:${block.lines.endLine}`;
}
function selectOne2(block) {
  return { blocks: [block] };
}
function selectBlocks2(blocks) {
  const sorted = [...blocks].sort(
    (a, b) => a.lines.startLine - b.lines.startLine || a.lines.endLine - b.lines.endLine
  );
  return { blocks: sorted };
}
function hasBlock2(selection, block) {
  const key = blockKey2(block);
  return selection.blocks.some((b) => blockKey2(b) === key);
}
function selectBlocksInLineRanges(doc, ranges, options) {
  const blocks = [];
  const seen = /* @__PURE__ */ new Set();
  for (const range of ranges) {
    if (range.startLine > range.endLine) continue;
    const start = Math.max(1, Math.min(doc.lines, range.startLine));
    const end = Math.max(1, Math.min(doc.lines, range.endLine));
    for (let line = start; line <= end; line += 1) {
      const block = detectBlock2(doc, line, options);
      if (block && !seen.has(blockKey2(block))) {
        seen.add(blockKey2(block));
        blocks.push(block);
      }
    }
  }
  return selectBlocks2(blocks);
}
function selectionLineRanges2(docLines, selection) {
  return mergeLineRanges2(
    docLines,
    selection.blocks.map((block) => block.lines)
  );
}
function selectionSegments2(selection, options) {
  const unique = [...new Map(selection.blocks.map((block) => [blockKey2(block), block])).values()];
  const { blocks } = selectBlocks2(
    unique.filter(
      (block) => !unique.some(
        (other) => other !== block && other.lines.startLine <= block.lines.startLine && other.lines.endLine >= block.lines.endLine
      )
    )
  );
  const segments = [];
  for (const block of blocks) {
    const last = segments[segments.length - 1];
    if (last && (block.lines.startLine <= last.endLine || options.lineMap.nextNonEmpty[last.endLine + 1] === block.lines.startLine)) {
      last.endLine = Math.max(last.endLine, block.lines.endLine);
      continue;
    }
    segments.push({ ...block.lines });
  }
  return { blocks, segments };
}
function renumberList2(doc, parse, line) {
  if (line < 1 || line > doc.lines) return [];
  const at = (n2) => {
    const p = parse(doc.line(n2).text);
    if (!isListLine2(p) || listMarkerType2(p) !== "ordered") return null;
    return { indent: p.indent.width, quote: p.quote.depth, p };
  };
  let seed = at(line);
  if (!seed && line > 1) seed = at(line - 1);
  if (!seed && line < doc.lines) seed = at(line + 1);
  if (!seed) return [];
  let start = line;
  while (start > 1) {
    const prev = at(start - 1);
    if (!prev || prev.indent !== seed.indent || prev.quote !== seed.quote) break;
    start -= 1;
  }
  let end = line;
  while (end < doc.lines) {
    const next = at(end + 1);
    if (!next || next.indent !== seed.indent || next.quote !== seed.quote) break;
    end += 1;
  }
  const changes = [];
  let n = 1;
  for (let i = start; i <= end; i++) {
    const row = at(i);
    if (!row) continue;
    const lineObj = doc.line(i);
    const marker = listMarkerText2(row.p);
    const from = lineObj.from + row.p.quote.prefix.length + row.p.indent.raw.length;
    const to = from + marker.length;
    const insert = `${n}. `;
    if (marker !== insert) {
      changes.push({ from, to, insert });
    }
    n += 1;
  }
  return changes;
}
function renumberRunsNear2(doc, parse, anchors) {
  const changes = [];
  const seen = /* @__PURE__ */ new Set();
  for (const anchor of anchors) {
    for (const c of renumberList2(doc, parse, anchor)) {
      const key = `${c.from}:${c.to}:${c.insert}`;
      if (seen.has(key)) continue;
      seen.add(key);
      changes.push(c);
    }
  }
  return changes;
}
function buildPosMapper2(changes, originalLength) {
  const sorted = [...changes].sort((a, b) => a.from - b.from);
  const segments = [];
  let m = 0;
  let o = 0;
  for (const c of sorted) {
    if (c.from > o) {
      segments.push({ mStart: m, oStart: o, len: c.from - o, insert: false });
      m += c.from - o;
    }
    if (c.insert.length > 0) {
      segments.push({ mStart: m, oStart: c.from, len: c.insert.length, insert: true });
      m += c.insert.length;
    }
    o = c.to;
  }
  if (o < originalLength) {
    const len = originalLength - o;
    segments.push({ mStart: m, oStart: o, len, insert: false });
    m += len;
  }
  const deleted = sorted.filter((c) => c.to > c.from);
  const findSegment = (mPos) => {
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (mPos >= s.mStart && mPos < s.mStart + s.len) return i;
    }
    return -1;
  };
  return {
    forward: (pos) => {
      for (const c of deleted) {
        if (pos >= c.from && pos < c.to) return null;
      }
      for (const s of segments) {
        if (s.insert) continue;
        if (pos >= s.oStart && pos < s.oStart + s.len) return s.mStart + (pos - s.oStart);
      }
      return m;
    },
    backward: (pos) => {
      const i = findSegment(pos);
      if (i >= 0) {
        const s = segments[i];
        return s.insert ? "insert" : s.oStart + (pos - s.mStart);
      }
      const last = segments[segments.length - 1];
      return last ? last.insert ? "insert" : last.oStart + last.len : pos;
    }
  };
}
function stringDoc2(text) {
  const parts = text.length === 0 ? [""] : text.split("\n");
  const starts = [0];
  for (let i = 0; i < parts.length - 1; i++) {
    starts.push(starts[i] + parts[i].length + 1);
  }
  const lineCount = parts.length;
  const line = (n) => {
    if (n < 1 || n > lineCount) {
      throw new Error(`stringDoc.line: ${n} not in 1..${lineCount}`);
    }
    const from = starts[n - 1];
    const to = n < lineCount ? starts[n] - 1 : text.length;
    return { text: text.slice(from, to), from, to };
  };
  return {
    lines: lineCount,
    length: text.length,
    line,
    lineAt: (pos) => {
      const p = Math.max(0, Math.min(text.length, pos));
      for (let i = lineCount; i >= 1; i--) {
        if (starts[i - 1] <= p) return { number: i };
      }
      return { number: 1 };
    },
    sliceString: (from, to) => text.slice(from, to)
  };
}
function captureMoveSource2(doc, selection, options) {
  const { blocks, segments } = selectionSegments2(selection, options);
  if (segments.length === 0) return null;
  const text = (from, to) => doc.sliceString(doc.line(from).from, doc.line(to).to);
  let content = text(segments[0].startLine, segments[0].endLine);
  const offsets = [0];
  for (let i = 1; i < segments.length; i++) {
    const upper = segments[i - 1].endLine;
    const lower = segments[i].startLine;
    const blankAbove = options.lineMap.nextNonEmpty[upper + 1] - upper - 1;
    const blankBelow = lower - options.lineMap.prevNonEmpty[lower - 1] - 1;
    const removed = { startLine: upper + 1 + blankAbove, endLine: lower - 1 - blankBelow };
    const kept = collapsedBlankLines2(
      doc,
      {
        upper: facingAt2(doc, upper, options),
        lower: facingAt2(doc, lower, options),
        blankAbove,
        blankBelow,
        removed
      },
      options
    );
    content += `
${"\n".repeat(kept)}`;
    offsets.push(content.length);
    content += text(segments[i].startLine, segments[i].endLine);
  }
  const starts = blocks.map((block) => {
    const at = segments.findIndex((s) => block.lines.startLine <= s.endLine);
    return offsets[at] + doc.line(block.lines.startLine).from - doc.line(segments[at].startLine).from;
  });
  const firstLine = segments[0].startLine;
  const lastLine = segments[segments.length - 1].endLine;
  const standalone = (line, block) => {
    if (block.type !== "paragraph" && block.type !== "blockquote") {
      return isStandalone2(doc, block, options);
    }
    const run = runLines2(doc, line, options);
    return segments.some((s) => s.startLine <= run.startLine && run.endLine <= s.endLine);
  };
  const end = (line, block) => {
    const facing = detectBlock2(doc, line, options);
    if (!facing) throw new Error(`md-dragger: no block at payload line ${line}`);
    return {
      type: facing.type,
      run: runKind2(doc, line, options),
      standalone: standalone(line, block),
      selected: block.type
    };
  };
  return {
    blocks,
    segments,
    content,
    starts,
    first: end(firstLine, blocks[0]),
    last: end(lastLine, blocks[blocks.length - 1])
  };
}
function moveTx2(params) {
  const { sourceDoc, plan } = params;
  const targetDoc = plan.position.doc;
  const { tabSize } = plan;
  const parse = (text) => parseLine2(text, tabSize);
  if (plan.allowIndent) {
    const relevelled = relevelInPlace2(
      sourceDoc,
      plan.captured,
      (blocks, text, starts) => project2(plan, blocks, text, starts)
    );
    const edit = compileDocEdit2(sourceDoc, relevelled, parse);
    const block = plan.captured.blocks[0];
    if (plan.captured.blocks.length === 1 && block.type === "list-item") {
      edit.moved = { sourceDoc, sourceRanges: [block.lines], targetStartLine: block.lines.startLine };
    }
    return [edit];
  }
  const step = moveInsertion2(sourceDoc, plan);
  if (isReject2(step)) return step;
  const { insertion, removals } = step;
  if (plan.mode === "copy" || sourceDoc !== targetDoc) {
    const inserted = compileMoveDestination2(targetDoc, [insertion], parse, sourceDoc, plan, insertion);
    return plan.mode === "copy" ? [inserted] : [inserted, compileDocEdit2(sourceDoc, removals, parse)];
  }
  return [compileMoveDestination2(sourceDoc, [insertion, ...removals], parse, sourceDoc, plan, insertion)];
}
function compileMoveDestination2(doc, geometry, parse, sourceDoc, plan, insertion) {
  const edit = compileDocEdit2(doc, geometry, parse);
  const block = plan.captured.blocks[0];
  if (plan.mode !== "move" || plan.captured.blocks.length !== 1 || block.type !== "list-item") return edit;
  const offset = insertion.from + geometry.reduce(
    (delta, change) => change.from < insertion.from ? delta + change.insert.length - (change.to - change.from) : delta,
    0
  );
  const firstContent = insertion.insert.search(/[^\n]/);
  if (firstContent < 0) return edit;
  const updated = stringDoc2(applyChanges2(doc, geometry));
  const targetStartLine = updated.lineAt(offset + firstContent).number;
  return { ...edit, moved: { sourceDoc, sourceRanges: [block.lines], targetStartLine } };
}
function moveInsertion2(sourceDoc, plan) {
  const targetDoc = plan.position.doc;
  const { tabSize } = plan;
  const text = project2(plan, plan.captured.blocks, plan.captured.content, plan.captured.starts);
  if (!text.length) return reject2("no_insert_text");
  const item = {
    type: "list-item",
    run: "list",
    standalone: false,
    selected: "list-item"
    /* ListItem */
  };
  const payload = plan.asItems ? { text, first: item, last: item } : { text, first: plan.captured.first, last: plan.captured.last };
  const sourceLineMap = getLineMap2(sourceDoc, { tabSize });
  const removals = plan.captured.segments.map(
    (segment) => removeSegment2(sourceDoc, segment, {
      lineMap: sourceLineMap,
      tabSize,
      renumbers: true,
      blocks: plan.captured.blocks
    })
  );
  if (plan.mode === "copy" || sourceDoc !== targetDoc) {
    const targetLineMap = getLineMap2(targetDoc, { tabSize });
    const first = plan.captured.segments[0].startLine;
    const insertion2 = insertIntoGap2(targetDoc, plan.gap, payload, {
      lineMap: targetLineMap,
      tabSize,
      parent: plan.position.parent,
      standalone: (block) => isStandalone2(targetDoc, block, { lineMap: targetLineMap }),
      fromQuote: (line) => {
        if (sourceDoc !== targetDoc) return false;
        const run = quoteRunAt2(targetLineMap, line);
        return run.startLine <= first && first <= run.endLine;
      },
      zone: plan.position.zone,
      line: plan.position.line
    });
    return { insertion: insertion2, removals };
  }
  const insertion = insertAfterRemoval2(sourceDoc, plan, payload, removals);
  if (isReject2(insertion)) return insertion;
  return { insertion, removals };
}
function project2(plan, blocks, sourceContent, starts) {
  return insertTextForMove2({
    blocks,
    sourceContent,
    starts,
    position: plan.position,
    asItems: plan.asItems,
    tabSize: plan.tabSize,
    indentUnit: plan.indentUnit
  });
}
function relevelInPlace2(doc, { blocks, segments }, project22) {
  return segments.map((s) => {
    const from = doc.line(s.startLine).from;
    const to = doc.line(s.endLine).to;
    const own = blocks.filter(
      (block) => block.lines.startLine >= s.startLine && block.lines.startLine <= s.endLine
    );
    const starts = own.map((block) => doc.line(block.lines.startLine).from - from);
    return { from, to, insert: project22(own, doc.sliceString(from, to), starts) };
  });
}
var removedDocs2 = /* @__PURE__ */ new WeakMap();
function insertAfterRemoval2(doc, plan, payload, removals) {
  const { tabSize } = plan;
  const deletions = [...removals].sort((a, b) => a.from - b.from);
  const key = deletions.map((d) => `${d.from}:${d.to}`).join(",");
  let memo = removedDocs2.get(doc);
  if ((memo == null ? void 0 : memo.key) !== key) {
    const fresh = stringDoc2(applyChanges2(doc, deletions));
    inheritFrontmatterEnd2(fresh, doc);
    memo = { key, removed: fresh };
    removedDocs2.set(doc, memo);
  }
  const { removed } = memo;
  const lineMap = getLineMap2(removed, { tabSize });
  const lineAfterRemoval = (line2) => removed.lineAt(offsetAfterRemoval2(deletions, doc.line(line2).from)).number;
  const docLineMap = getLineMap2(doc, { tabSize });
  const segment = plan.captured.segments.find((s) => plan.gap.seam >= s.startLine && plan.gap.seam <= s.endLine);
  const below = !plan.gap.below ? 0 : !segment ? plan.gap.seam : docLineMap.nextNonEmpty[segment.endLine + 1];
  const at = gapAt2(removed, below > 0 ? lineAfterRemoval(below) : removed.lines + 1, { lineMap, tabSize });
  if (at.type !== "gap") return reject2(at.reason);
  const parent = plan.position.parent && blockAt2(removed, lineAfterRemoval(plan.position.parent.lines.startLine), { tabSize });
  const originalLine = (line2) => doc.lineAt(offsetBeforeRemoval2(deletions, removed.line(line2).from)).number;
  const standalone = (block) => isStandalone2(doc, blockAt2(doc, originalLine(block.lines.startLine), { tabSize }), { lineMap: docLineMap });
  const fromQuote = (line2) => {
    const run = quoteRunAt2(docLineMap, originalLine(line2));
    const first = plan.captured.segments[0].startLine;
    return run.startLine <= first && first <= run.endLine;
  };
  const dropLine = (line2) => {
    const from = doc.line(line2).from;
    const cut = deletions.find((d) => d.from < from && from < d.to);
    return removed.lineAt(offsetAfterRemoval2(deletions, cut ? cut.from : from)).number;
  };
  const line = plan.position.line > doc.lines ? removed.lines + 1 : dropLine(plan.position.line);
  const insertion = insertIntoGap2(removed, at.gap, payload, {
    lineMap,
    tabSize,
    parent,
    standalone,
    fromQuote,
    zone: plan.position.zone,
    line
  });
  const pos = offsetBeforeRemoval2(deletions, insertion.from);
  return { from: pos, to: pos, insert: insertion.insert };
}
function offsetBeforeRemoval2(deletions, pos) {
  let original = pos;
  for (const d of deletions) {
    if (d.from > original) break;
    original += d.to - d.from;
  }
  return original;
}
function offsetAfterRemoval2(deletions, pos) {
  let removedBefore = 0;
  for (const d of deletions) {
    if (pos > d.from && pos < d.to) throw new Error(`md-dragger: offset ${pos} lies inside a moved range`);
    if (d.to <= pos) removedBefore += d.to - d.from;
  }
  return pos - removedBefore;
}
function compileDocEdit2(doc, geometry, parse) {
  if (geometry.length === 0) {
    return { doc, changes: [] };
  }
  const changes = sortChanges2(geometry);
  const edited = stringDoc2(applyChanges2(doc, changes));
  const anchors = renumberAnchors2(doc, changes, edited, parse);
  const renumber = renumberRunsNear2(edited, parse, anchors);
  if (renumber.length === 0) {
    return { doc, changes };
  }
  return { doc, changes: composeOnOriginal2(doc, changes, renumber) };
}
function renumberAnchors2(doc, geometry, edited, parse) {
  const sorted = [...geometry].sort((a, b) => a.from - b.from);
  const mapper = buildPosMapper2(sorted, doc.length);
  const anchors = /* @__PURE__ */ new Set();
  const addRow = (mPos) => {
    const p = Math.max(0, Math.min(edited.length, mPos));
    anchors.add(edited.lineAt(p).number);
  };
  for (const c of sorted) {
    if (c.insert.length > 0) {
      const start = c.from + editedDeltaBefore2(sorted, c.from) + leadingNewlines2(c.insert);
      const end = c.from + editedDeltaBefore2(sorted, c.from) + c.insert.length - trailingNewlines2(c.insert);
      const first = firstContentLine2(c.insert);
      const last = lastContentLine2(c.insert);
      if (start > 0 && continuesOrderedRun2(parse(first), parse(lineTextAt2(edited, start - 1)))) {
        addRow(start - 1);
      }
      if (end < edited.length && continuesOrderedRun2(parse(last), parse(lineTextAt2(edited, end + 1)))) {
        addRow(end + 1);
      }
      const rows = edited.lineAt(Math.min(end + 1, edited.length)).number;
      for (let row = edited.lineAt(start).number; row <= rows; row++) {
        if (startsListUnderList2(edited, row - 1, parse(edited.line(row).text), parse)) anchors.add(row);
      }
    }
    if (c.to > c.from) {
      const end = c.to < doc.length ? mapper.forward(c.to) : null;
      const keepsTerminator = doc.line(doc.lineAt(c.to).number).from < c.to;
      const after = end !== null && keepsTerminator ? end + 1 : end;
      const blank = (line) => line < 1 || doc.line(line).text.trim().length === 0;
      if (c.from > 0) {
        const before = mapper.forward(c.from - 1);
        if (before !== null) {
          const r1 = parse(lineTextAt2(edited, before));
          const lastDeleted = parse(lineTextAt2(doc, c.to - 1));
          const tightAbove = !blank(doc.lineAt(c.from - 1).number + 1);
          if (tightAbove && continuesOrderedRun2(r1, lastDeleted)) addRow(before);
          if (after !== null && continuesOrderedRun2(r1, parse(lineTextAt2(edited, after)))) addRow(before);
        }
      }
      if (after !== null) {
        const r2 = parse(lineTextAt2(edited, after));
        const first = doc.lineAt(c.from).number;
        const firstDeleted = parse(doc.line(first).text);
        let above = first - 1;
        while (above > 0 && blank(above)) above--;
        const head = above === 0 || !continuesOrderedRun2(parse(doc.line(above).text), firstDeleted);
        const tightBelow = !blank(doc.lineAt(c.to - 1).number);
        if ((tightBelow || head) && continuesOrderedRun2(firstDeleted, r2)) addRow(after);
        if (keepsTerminator && c.insert.length === 0) {
          let level = doc.lineAt(c.to - 1).number;
          while (level > first && (blank(level) || parse(doc.line(level).text).indent.width > r2.indent.width)) {
            level--;
          }
          if (continuesOrderedRun2(parse(doc.line(level).text), r2)) addRow(after);
        }
        const row = edited.lineAt(after).number;
        if (startsListUnderList2(edited, row - 1, parse(edited.line(row).text), parse)) addRow(after);
      }
    }
  }
  return [...anchors];
}
function lineTextAt2(doc, pos) {
  return doc.line(doc.lineAt(pos).number).text;
}
function composeOnOriginal2(doc, geometry, renumber) {
  const sorted = [...geometry].sort((a, b) => a.from - b.from);
  const mapper = buildPosMapper2(sorted, doc.length);
  const writes = sorted.filter((c) => c.insert.length > 0).map((c) => ({
    from: c.from,
    to: c.to,
    pure: c.from === c.to,
    start: c.from + editedDeltaBefore2(sorted, c.from),
    insert: c.insert
  }));
  const mapped = [];
  for (const r of [...renumber].sort((a, b) => b.from - a.from)) {
    const write = writes.find((w) => r.from >= w.start && r.to <= w.start + w.insert.length);
    if (write) {
      write.insert = write.insert.slice(0, r.from - write.start) + r.insert + write.insert.slice(r.to - write.start);
      continue;
    }
    const from = mapper.backward(r.from);
    const to = mapper.backward(r.to);
    if (typeof from === "number" && typeof to === "number") {
      const seam = writes.find((w) => w.pure && w.from === from);
      if (seam) {
        seam.insert += r.insert;
        seam.to = to;
      } else {
        mapped.push({ from, to, insert: r.insert });
      }
    }
  }
  const deletions = sorted.filter((c) => c.insert.length === 0);
  return sortChanges2([...writes.map(({ from, to, insert }) => ({ from, to, insert })), ...deletions, ...mapped]);
}
function editedDeltaBefore2(sorted, from) {
  let delta = 0;
  for (const c of sorted) {
    if (c.from >= from) break;
    delta += c.insert.length - (c.to - c.from);
  }
  return delta;
}
function leadingNewlines2(text) {
  return text.length - text.replace(/^\n+/, "").length;
}
function trailingNewlines2(text) {
  return text.length - text.replace(/\n+$/, "").length;
}
function firstContentLine2(text) {
  for (const line of text.split("\n")) {
    if (line.trim().length > 0) return line;
  }
  return "";
}
function lastContentLine2(text) {
  const lines = text.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    if (lines[i].trim().length > 0) return lines[i];
  }
  return "";
}
function applyChanges2(doc, changes) {
  let out = "";
  let pos = 0;
  for (const c of [...changes].sort((a, b) => a.from - b.from)) {
    out += doc.sliceString(pos, c.from) + c.insert;
    pos = c.to;
  }
  return out + doc.sliceString(pos, doc.length);
}
function sortChanges2(changes) {
  const key = (c) => `${c.from}:${c.to}:${c.insert}`;
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const c of [...changes].sort((a, b) => b.from - a.from || b.to - a.to)) {
    const k = key(c);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(c);
  }
  return out;
}
function planMove2(input) {
  var _a, _b, _c;
  const { sourceDoc, tabSize } = input;
  const targetDoc = input.position.doc;
  const sourceLineMap = getLineMap2(sourceDoc, { tabSize });
  const captured = (_a = input.captured) != null ? _a : captureMoveSource2(sourceDoc, input.selection, { lineMap: sourceLineMap, tabSize });
  if (!captured) return { type: "reject", reason: "empty_selection" };
  if (captured.blocks.some((block) => isNestedBlock2(sourceDoc, block, { lineMap: sourceLineMap, tabSize }))) {
    return { type: "reject", reason: "nested_block" };
  }
  const lineMap = getLineMap2(targetDoc, { tabSize });
  const at = gapAt2(targetDoc, input.position.line, { lineMap, tabSize });
  if (at.type === "interior") return { type: "reject", reason: at.reason };
  const { gap } = at;
  const mode = (_b = input.mode) != null ? _b : "move";
  const moving = (line2) => mode === "move" && sourceDoc === targetDoc && captured.segments.some((s) => line2 >= s.startLine && line2 <= s.endLine);
  const zone = effectiveZone2(targetDoc, gap, input.position, captured, { lineMap, tabSize, moving });
  const interior = gap.above !== null && gap.below !== null && gap.blankLines > 0;
  const line = interior ? input.position.line : gap.seam;
  const position = { doc: targetDoc, line, parent: input.position.parent, zone };
  const decision = canDropAt2(captured, gap, { lineMap, tabSize, sourceDoc });
  if (!decision.allowDrop) return { type: "reject", reason: decision.rejectReason };
  const asItems = listConversion2(captured, gap, position.parent, { lineMap, tabSize });
  const plan = {
    position,
    gap,
    captured,
    mode,
    asItems,
    allowIndent: false,
    tabSize,
    indentUnit: input.indentUnit
  };
  if (mode === "move" && sourceDoc === targetDoc) {
    const self = selfDrop2({
      doc: targetDoc,
      blocks: captured.blocks,
      segments: captured.segments,
      targetLineNumber: gap.seam,
      parseLineWithQuote: (text) => parseLine2(text, tabSize),
      lineMap,
      position,
      tabSize,
      indentUnit: input.indentUnit
    });
    plan.allowIndent = self.allowInPlaceIndentChange;
    if (self.inSelfRange && !self.allowInPlaceIndentChange && asItems === null) {
      const reason = (_c = self.rejectReason) != null ? _c : "self_range_blocked";
      const ownGap = gap.seam === captured.segments[0].startLine || gap.seam === canonicalSeam2(targetDoc, captured.segments[captured.segments.length - 1].endLine + 1, { lineMap });
      if (zone === void 0 || reason !== "self_range_blocked" || !ownGap) return { type: "reject", reason };
      const edits = moveTx2({ sourceDoc: targetDoc, plan });
      if (!Array.isArray(edits)) return edits;
      if (applyChanges2(targetDoc, edits[0].changes) === targetDoc.sliceString(0, targetDoc.length)) {
        return { type: "reject", reason };
      }
    }
  }
  if (!plan.allowIndent && createsFrontmatter2({ sourceDoc, sourceLineMap, targetDoc, gap, captured, mode })) {
    return { type: "reject", reason: "frontmatter_fence" };
  }
  if (plan.allowIndent) plan.position = { ...position, line: gap.seam };
  else if (gap.above && !gap.below) plan.position = { ...position, line: lineMap.prevNonEmpty[gap.seam - 1] + 1 };
  if (!interior || plan.allowIndent) return { type: "ok", value: plan };
  const step = moveInsertion2(sourceDoc, plan);
  if (isReject2(step)) return { type: "reject", reason: step.reason };
  const written = targetDoc.lineAt(step.insertion.from).number;
  plan.position = { ...position, line: Math.max(gap.seam - gap.blankLines, Math.min(gap.seam, written)) };
  return { type: "ok", value: plan };
}
function effectiveZone2(doc, gap, { zone, parent }, captured, options) {
  const joins = (end, line, lower) => isLinePayloadEnd2(end) && runKind2(doc, line, options) === end.run && !calloutCovers2(doc, line, line, options) && !/^(=+|-+)\s*$/.test(parseLine2(lower, options.tabSize).body);
  if (zone === void 0 || !isLinePayloadEnd2(captured.first) && !isLinePayloadEnd2(captured.last)) return void 0;
  if (gap !== null && listConversion2(captured, gap, parent, options) !== null) return void 0;
  const above = (gap == null ? void 0 : gap.above) ? options.lineMap.prevNonEmpty[gap.seam - 1] : 0;
  const below = (gap == null ? void 0 : gap.below) ? gap.seam : 0;
  const target = zone === "joinAbove" ? above : zone === "joinBelow" ? below : 0;
  if (target > 0 && options.moving(target)) return void 0;
  if (parent !== null) return "apart";
  const firstLine = captured.content.split("\n", 1)[0];
  if (zone === "joinAbove" && above > 0 && joins(captured.first, above, firstLine)) return "joinAbove";
  if (zone === "joinBelow" && below > 0 && joins(captured.last, below, doc.line(below).text)) return "joinBelow";
  return "apart";
}
function createsFrontmatter2(params) {
  const { sourceDoc, sourceLineMap, targetDoc, gap, captured, mode } = params;
  const { segments } = captured;
  const payloadFirst = sourceDoc.line(segments[0].startLine).text;
  if (sourceDoc !== targetDoc || mode === "copy") {
    const startsTarget = gap.above === null && gap.below === null ? frontmatterEndLine2(targetDoc) === 0 && YAML_FENCE_RE2.test(payloadFirst) : startsWithFence2(targetDoc, gap.above === null ? payloadFirst : targetDoc.line(1).text);
    if (startsTarget && countFences2(targetDoc) + countFences2(sourceDoc, segments) >= 2) {
      return true;
    }
    return mode === "move" && removalCreatesFrontmatter2(sourceDoc, sourceLineMap, segments);
  }
  const aboveLine = gap.above ? sourceLineMap.prevNonEmpty[gap.seam - 1] : 0;
  const topEdge = gap.above === null || segments[0].startLine === 1 && aboveLine <= segments[0].endLine;
  const first = topEdge ? payloadFirst : firstLineAfterRemoval2(sourceDoc, sourceLineMap, segments[0]);
  return startsWithFence2(sourceDoc, first) && countFences2(sourceDoc) >= 2;
}
function removalCreatesFrontmatter2(doc, lineMap, segments) {
  if (!startsWithFence2(doc, firstLineAfterRemoval2(doc, lineMap, segments[0]))) return false;
  return countFences2(doc) - countFences2(doc, segments) >= 2;
}
function startsWithFence2(doc, firstLine) {
  if (frontmatterEndLine2(doc) > 0 || doc.line(1).text.trim().length === 0) return false;
  return firstLine !== null && YAML_FENCE_RE2.test(firstLine);
}
function firstLineAfterRemoval2(doc, lineMap, segment) {
  if (segment.startLine !== 1) return doc.line(1).text;
  const next = segment.endLine < doc.lines ? lineMap.nextNonEmpty[segment.endLine + 1] : 0;
  return next > 0 ? doc.line(next).text : null;
}
function countFences2(doc, ranges = [{ startLine: 1, endLine: doc.lines }]) {
  let count = 0;
  for (const { startLine, endLine } of ranges) {
    for (let line = startLine; line <= endLine; line++) if (YAML_FENCE_RE2.test(doc.line(line).text)) count++;
  }
  return count;
}
function dropIndentWidth2(position, options) {
  var _a, _b;
  if (((_a = position.parent) == null ? void 0 : _a.type) === "list-item") {
    const lineMap = getLineMap2(position.doc, { tabSize: options.tabSize });
    const meta = getLineMetaAt2(lineMap, position.parent.lines.startLine);
    const base = (_b = meta == null ? void 0 : meta.indentWidth) != null ? _b : 0;
    return base + options.indentUnit;
  }
  return 0;
}
function planDelete(params) {
  const { doc, selection, tabSize } = params;
  const lineMap = getLineMap2(doc, { tabSize });
  const { blocks, segments } = selectionSegments2(selection, { lineMap });
  if (segments.length === 0) return reject2("empty_selection");
  if (removalCreatesFrontmatter2(doc, lineMap, segments)) return reject2("frontmatter_fence");
  const changes = segments.map((segment) => removeSegment2(doc, segment, { lineMap, tabSize, renumbers: false, blocks })).filter((change) => change.to > change.from).sort((a, b) => b.from - a.from);
  if (changes.length === 0) return reject2("empty_selection");
  return { doc, changes };
}

// node_modules/.pnpm/md-dragger@3.2.0_@codemirror+state@6.7.6_@codemirror+view@6.43.15/node_modules/md-dragger/dist/npm/runtime.mjs
function selectionFromOutputs2(outputs) {
  let selection = null;
  for (const output of outputs) {
    if (output.type === "selection_changed" || output.type === "drag_source_changed" || output.type === "drag_over") {
      selection = output.selection;
    } else if (output.type === "cancelled" || output.type === "terminal" || output.type === "dropped") {
      selection = null;
    }
  }
  return selection;
}
function dropSeamState2(outputs, doc) {
  let position = null;
  let invalid = false;
  let mode;
  for (const output of outputs) {
    if (output.type === "drag_over") {
      const onView = output.drop.position && output.drop.position.doc === doc ? output.drop.position : null;
      position = onView;
      invalid = onView !== null && output.drop.rejectReason != null;
      mode = output.drop.mode;
    } else if (output.type === "dropped" || output.type === "cancelled" || output.type === "terminal") {
      position = null;
    }
  }
  return { position, invalid, mode };
}
function dragSelectionDoc2(outputs) {
  let doc = null;
  for (const output of outputs) {
    if (output.type === "drag_source_changed") {
      doc = output.sourceDoc;
    } else if (output.type === "drag_over") {
      doc = output.sourceDoc;
    } else if (output.type === "cancelled" || output.type === "terminal" || output.type === "dropped") {
      doc = null;
    }
  }
  return doc;
}

// node_modules/.pnpm/md-dragger@3.2.0_@codemirror+state@6.7.6_@codemirror+view@6.43.15/node_modules/md-dragger/dist/npm/runtime/modules.mjs
var TICK_MS = 16;
function autoScroll(port, config) {
  const cfg = () => typeof config === "function" ? config() : config;
  let tick = null;
  let point = null;
  const nudge = () => {
    if (point === null) return;
    const active = cfg();
    if (active.edgeZonePx <= 0 || active.maxSpeedPx <= 0) return;
    port.nudge(point, active);
  };
  const start = () => {
    stop();
    tick = setInterval(nudge, TICK_MS);
  };
  const stop = () => {
    if (tick !== null) {
      clearInterval(tick);
      tick = null;
    }
  };
  return {
    name: "auto-scroll",
    onDragStart(ctx) {
      point = ctx.point;
      start();
      nudge();
    },
    onDragMove(ctx) {
      point = ctx.point;
      nudge();
    },
    onDragEnd: stop,
    onCancel: stop,
    destroy: stop
  };
}

// src/shared/dom-selectors.ts
var ROOT_EDITOR_CLASS = "dge-root-editor";
var CARD_EDITOR_ATTR = "data-dge-card-editor";
var HANDLE_INSET_ATTR = "data-dge-handle-inset";
var HANDLE_KIND_ATTR = "data-dge-block-kind";
var DRAGGING_BODY_CLASS = "dge-dragging";
var DRAGGING_COPY_BODY_CLASS = "dge-dragging-copy";
var MOBILE_GESTURE_LOCK_CLASS = "dge-mobile-gesture-lock";
var INTERNAL_LINK_SELECTOR = ".internal-link, .cm-hmd-internal-link";
var EDITOR_MARKDOWN_LINK_SELECTOR = ".cm-link";
var FILE_EXPLORER_NOTE_SELECTOR = ".nav-file-title[data-path]";
var EXTERNAL_TARGET_ACTIVE_CLASS = "dge-external-target";
var DRAG_SOURCE_STYLE_ATTR = "data-dge-drag-source-style";
var DRAG_SOURCE_HIGHLIGHT_ATTR = "data-dge-drag-source-highlight";
var HANDLE_ICON_ATTR = "data-dge-handle-icon";

// src/shared/block-icons.ts
var BLOCK_TYPE_ICONS = {
  [BlockType.Paragraph]: "pilcrow",
  [BlockType.Heading]: "heading",
  [BlockType.ListItem]: "list",
  [BlockType.Blockquote]: "quote",
  [BlockType.CodeBlock]: "code",
  [BlockType.Table]: "table",
  [BlockType.MathBlock]: "sigma",
  [BlockType.Callout]: "message-square",
  [BlockType.Comment]: "message-square-dashed",
  [BlockType.HorizontalRule]: "minus",
  [BlockType.Unknown]: "pilcrow"
};
function blockIcon(block) {
  const marker = block.marker;
  if ((marker == null ? void 0 : marker.kind) === "heading") return `heading-${marker.level}`;
  if ((marker == null ? void 0 : marker.kind) === "list") {
    if (marker.checked !== void 0) return "list-checks";
    if (marker.markerType === "ordered") return "list-ordered";
  }
  if ((marker == null ? void 0 : marker.kind) === "fence" && marker.fence !== "math") {
    return marker.fence === "comment" ? BLOCK_TYPE_ICONS[BlockType.Comment] : BLOCK_TYPE_ICONS[BlockType.CodeBlock];
  }
  return BLOCK_TYPE_ICONS[block.type];
}

// src/shared/block-kinds.ts
var HANDLE_BLOCK_KINDS = [
  "paragraph",
  "heading",
  "bullet",
  "ordered",
  "task",
  "quote",
  "code",
  "table",
  "callout",
  "other"
];
var LIST_BLOCK_KINDS = ["bullet", "ordered", "task"];
var KIND_BY_TYPE = {
  [BlockType.Paragraph]: "paragraph",
  [BlockType.Heading]: "heading",
  [BlockType.ListItem]: "bullet",
  [BlockType.Blockquote]: "quote",
  [BlockType.CodeBlock]: "code",
  [BlockType.Table]: "table",
  [BlockType.Callout]: "callout",
  [BlockType.MathBlock]: "other",
  [BlockType.Comment]: "other",
  [BlockType.HorizontalRule]: "other",
  [BlockType.Unknown]: "other"
};
function handleBlockKind(block) {
  const { marker } = block;
  if (block.type === BlockType.ListItem && (marker == null ? void 0 : marker.kind) === "list") {
    if (marker.checked !== void 0) return "task";
    if (marker.markerType === "ordered") return "ordered";
  }
  return KIND_BY_TYPE[block.type];
}

// src/platform/obsidian/external-note-targets.ts
var import_state5 = require("@codemirror/state");

// src/platform/obsidian/note-drop-target.ts
var import_obsidian = require("obsidian");
function resolveElementTarget(element, linkFile, app, editorLinkpath) {
  var _a, _b;
  if (element.matches(`${INTERNAL_LINK_SELECTOR}, ${EDITOR_MARKDOWN_LINK_SELECTOR}`)) {
    const raw = (_b = (_a = element.getAttribute("data-href")) != null ? _a : element.getAttribute("href")) != null ? _b : editorLinkpath;
    if (!linkFile || !raw) return null;
    const [path, fragment] = raw.split("|", 1)[0].split("#", 2);
    if (!path.trim() && (fragment == null ? void 0 : fragment.trim())) return markdownFile(linkFile);
    const linkpath = decodeLinkpath(path);
    if (!linkpath) return null;
    return markdownFile(app.metadataCache.getFirstLinkpathDest(linkpath, linkFile.path));
  }
  if (element.matches(FILE_EXPLORER_NOTE_SELECTOR)) {
    const path = element.getAttribute("data-path");
    if (!path) return null;
    return markdownFile(app.vault.getAbstractFileByPath(path));
  }
  return null;
}
function internalLinkpathAtOffset(line, offset) {
  var _a;
  return (_a = destinationAtOffset(line, offset, /\[\[([^\]\n]+)\]\]/g, 1)) != null ? _a : destinationAtOffset(line, offset, /\[[^\]\n]*\]\(([^)\n]+)\)/g, 1);
}
function destinationAtOffset(line, offset, pattern, destinationGroup) {
  var _a;
  for (const match of line.matchAll(pattern)) {
    const start = match.index;
    const end = start + match[0].length;
    if (offset >= start && offset <= end) return (_a = match[destinationGroup]) != null ? _a : null;
  }
  return null;
}
function decodeLinkpath(path) {
  try {
    const decoded = decodeURIComponent(path).trim();
    return decoded || null;
  } catch (e) {
    return null;
  }
}
function markdownFile(file) {
  return file instanceof import_obsidian.TFile && file.extension.toLowerCase() === "md" ? file : null;
}

// src/platform/obsidian/external-note-targets.ts
var ExternalNoteTargets = class {
  constructor(deps) {
    this.deps = deps;
    this.activeElement = null;
    this.activeFile = null;
    this.snapshot = null;
    this.requestToken = 0;
    this.loading = false;
    this.destroyed = false;
    this.targetByDoc = /* @__PURE__ */ new WeakMap();
  }
  resolve(point, { selection }) {
    var _a, _b, _c, _d;
    if (this.destroyed) return void 0;
    const hit = this.deps.elementAtPoint(point);
    const noteElement = hit == null ? void 0 : hit.closest(`${INTERNAL_LINK_SELECTOR}, ${FILE_EXPLORER_NOTE_SELECTOR}`);
    const element = noteElement != null ? noteElement : hit == null ? void 0 : hit.closest(EDITOR_MARKDOWN_LINK_SELECTOR);
    if (!element) {
      this.clear();
      return void 0;
    }
    const link = element.matches(FILE_EXPLORER_NOTE_SELECTOR) ? null : this.deps.linkContext(element, point);
    const file = resolveElementTarget(element, (_a = link == null ? void 0 : link.file) != null ? _a : null, this.deps.app, link == null ? void 0 : link.linkpath);
    if (!file) {
      this.clear();
      return noteElement ? null : void 0;
    }
    const liveDoc = file.path === ((_b = this.deps.sourceFile()) == null ? void 0 : _b.path) ? this.deps.source().doc : (_c = this.deps.viewForFile(file)) == null ? void 0 : _c.state.doc;
    if (liveDoc) {
      this.activate(element, file);
      this.snapshot = null;
      this.loading = false;
      return { doc: liveDoc, line: liveDoc.lines + 1, parent: null };
    }
    if (this.activeElement !== element || ((_d = this.activeFile) == null ? void 0 : _d.path) !== file.path) {
      this.beginSnapshotLoad(element, file);
      return null;
    }
    if (this.snapshot) {
      this.markValid(element);
      this.targetByDoc.set(this.snapshot.doc, { snapshot: this.snapshot, source: this.deps.source(), selection });
      return { doc: this.snapshot.doc, line: this.snapshot.doc.lines + 1, parent: null };
    }
    if (!this.loading) this.beginSnapshotLoad(element, file);
    return null;
  }
  apply(edits) {
    for (const edit of edits) {
      const target = this.targetByDoc.get(edit.doc);
      if (target) return this.applyToClosedNote(edits, edit, target);
    }
    this.deps.applyLiveEdits(edits);
  }
  async applyToClosedNote(edits, destinationEdit, { snapshot, source, selection }) {
    const liveEdits = edits.filter((edit) => edit !== destinationEdit);
    await this.deps.app.vault.process(snapshot.file, (current) => {
      if (this.destroyed || source.doc !== this.deps.source().doc)
        throw new Error("Drag source changed before the drop was saved");
      if (this.deps.viewForFile(snapshot.file))
        throw new Error("Destination note opened before the drop was saved");
      if (current === snapshot.text) return applyChanges2(snapshot.doc, destinationEdit.changes);
      const doc = import_state5.Text.of(current.split("\n"));
      const plan = planMove2({
        sourceDoc: source.doc,
        selection,
        position: { doc, line: doc.lines + 1, parent: null },
        tabSize: source.tabSize,
        indentUnit: source.indentUnit,
        mode: liveEdits.length ? "move" : "copy"
      });
      if (plan.type === "reject") throw new Error("Drop could not be replanned: " + plan.reason);
      const replanned = moveTx2({ sourceDoc: source.doc, plan: plan.value });
      if (isReject2(replanned)) throw new Error("Drop could not be saved: " + replanned.reason);
      const targetEdit = replanned.find((edit) => edit.doc === doc);
      if (!targetEdit) throw new Error("Replanned drop has no destination edit");
      return applyChanges2(doc, targetEdit.changes);
    });
    if (liveEdits.length === 0) return;
    const currentSource = this.deps.source().doc;
    if (this.destroyed || liveEdits.some((edit) => edit.doc !== currentSource)) {
      this.deps.onPartialMove();
      throw new Error("Blocks were saved to the destination, but the source changed and was left intact");
    }
    this.deps.applyLiveEdits(liveEdits);
  }
  clear() {
    var _a;
    this.requestToken += 1;
    (_a = this.activeElement) == null ? void 0 : _a.classList.remove(EXTERNAL_TARGET_ACTIVE_CLASS);
    this.activeElement = null;
    this.activeFile = null;
    this.snapshot = null;
    this.loading = false;
  }
  destroy() {
    this.clear();
    this.destroyed = true;
  }
  activate(element, file) {
    var _a;
    if (this.activeElement !== element) (_a = this.activeElement) == null ? void 0 : _a.classList.remove(EXTERNAL_TARGET_ACTIVE_CLASS);
    this.activeElement = element;
    this.activeFile = file;
    this.requestToken += 1;
    this.markValid(element);
  }
  markValid(element) {
    element.classList.add(EXTERNAL_TARGET_ACTIVE_CLASS);
  }
  beginSnapshotLoad(element, file) {
    var _a;
    (_a = this.activeElement) == null ? void 0 : _a.classList.remove(EXTERNAL_TARGET_ACTIVE_CLASS);
    this.activeElement = element;
    this.activeFile = file;
    this.snapshot = null;
    this.loading = true;
    const token = ++this.requestToken;
    void this.deps.app.vault.cachedRead(file).then(
      (text) => {
        var _a2;
        if (this.destroyed || token !== this.requestToken) return;
        if (this.activeElement !== element || ((_a2 = this.activeFile) == null ? void 0 : _a2.path) !== file.path) return;
        const doc = import_state5.Text.of(text.split("\n"));
        const snapshot = { file, doc, text };
        this.snapshot = snapshot;
        this.loading = false;
        this.markValid(element);
      },
      () => {
        if (token === this.requestToken) this.loading = false;
      }
    );
  }
};

// src/platform/obsidian/views.ts
function getCodeMirrorView(markdownView) {
  var _a;
  const maybeView = (_a = markdownView.editor) == null ? void 0 : _a.cm;
  return maybeView != null ? maybeView : null;
}
function getCodeMirrorViewForFile(app, file) {
  var _a, _b, _c;
  for (const leaf of app.workspace.getLeavesOfType("markdown")) {
    if (((_b = (_a = leaf.view).getViewType) == null ? void 0 : _b.call(_a)) !== "markdown") continue;
    const markdownView = leaf.view;
    if (((_c = markdownView.file) == null ? void 0 : _c.path) !== file.path) continue;
    const editorView = getCodeMirrorView(markdownView);
    if (editorView) return editorView;
  }
  return null;
}
function getMarkdownViewAtElement(app, element) {
  var _a;
  for (const leaf of app.workspace.getLeavesOfType("markdown")) {
    const view = leaf.view;
    if (((_a = view.getViewType) == null ? void 0 : _a.call(view)) === "markdown" && view.containerEl.contains(element)) {
      return view;
    }
  }
  return null;
}

// src/platform/obsidian/fold-preserving-commit.ts
function relocateMovedFolds(folds, moved) {
  const result = [];
  let target = moved.targetStartLine - 1;
  for (const range of moved.sourceRanges) {
    const from = range.startLine - 1;
    const to = range.endLine - 1;
    for (const fold of folds) {
      if (fold.from >= from && fold.to <= to) {
        result.push({ from: target + fold.from - from, to: target + fold.to - from });
      }
    }
    target += to - from + 1;
  }
  return result;
}
function liveFoldModes(app) {
  var _a, _b;
  const modes = /* @__PURE__ */ new Map();
  for (const leaf of app.workspace.getLeavesOfType("markdown")) {
    if (((_b = (_a = leaf.view).getViewType) == null ? void 0 : _b.call(_a)) !== "markdown") continue;
    const markdownView = leaf.view;
    const view = getCodeMirrorView(markdownView);
    const mode = markdownView.currentMode;
    if (view && typeof (mode == null ? void 0 : mode.getFoldInfo) === "function" && typeof mode.applyFoldInfo === "function") {
      modes.set(view, mode);
    }
  }
  return modes;
}
function restoreFoldsAfterReorder(app, view, moves, commit) {
  var _a, _b;
  const mode = app ? liveFoldModes(app).get(view) : void 0;
  const before = (_b = (_a = mode == null ? void 0 : mode.getFoldInfo()) == null ? void 0 : _a.folds) != null ? _b : [];
  commit();
  if (!mode || before.length === 0) return;
  const folds = before.map((fold) => {
    const move = moves.find(({ from }) => fold.from + 1 >= from.startLine && fold.to + 1 <= from.endLine);
    const delta = move ? move.toStartLine - move.from.startLine : 0;
    return { from: fold.from + delta, to: fold.to + delta };
  });
  try {
    mode.applyFoldInfo({ folds, lines: view.state.doc.lines });
  } catch (e) {
    console.error("Dragger: List reordered, but its collapsed state could not be restored.");
  }
}
function applyFoldPreservingCommit(app, edits) {
  const destination = edits.find((edit) => edit.moved);
  const moved = destination == null ? void 0 : destination.moved;
  const modes = /* @__PURE__ */ new Map();
  if (moved) {
    for (const [view2, mode2] of liveFoldModes(app)) modes.set(view2, mode2);
  }
  const source = [...modes].find(([view2]) => view2.state.doc === (moved == null ? void 0 : moved.sourceDoc));
  const target = [...modes].find(([view2]) => view2.state.doc === (destination == null ? void 0 : destination.doc));
  if (!source || !target || !destination || !moved) {
    applyCommit(edits);
    return;
  }
  const [view, mode] = target;
  const before = view.state;
  const foldsBefore = source[1].getFoldInfo().folds;
  const folded = relocateMovedFolds(foldsBefore, moved);
  applyCommit(edits);
  try {
    if (source[0] === view && foldsBefore.length > 0) {
      const changes = before.changes(destination.changes);
      for (const fold of foldsBefore) {
        if (moved.sourceRanges.some((r) => r.startLine <= fold.to + 1 && r.endLine >= fold.from + 1)) continue;
        const start = before.doc.line(fold.from + 1).from;
        const end = before.doc.line(fold.to + 1).to;
        const from = view.state.doc.lineAt(changes.mapPos(start, 1)).number - 1;
        const to = view.state.doc.lineAt(changes.mapPos(end, -1)).number - 1;
        if (to - from === fold.to - fold.from) folded.push({ from, to });
      }
    }
    if (!folded.length) return;
    const info = mode.getFoldInfo();
    const folds = new Map(info.folds.map((fold) => [fold.from, fold]));
    const retained = folds.size;
    for (const fold of folded) {
      if (!folds.has(fold.from)) folds.set(fold.from, fold);
    }
    if (folds.size !== retained) mode.applyFoldInfo({ folds: [...folds.values()], lines: view.state.doc.lines });
  } catch (e) {
    console.error("Dragger: Block moved, but its collapsed state could not be restored.");
  }
}

// src/platform/codemirror/handle-geometry.ts
var import_view6 = require("@codemirror/view");

// src/platform/codemirror/handle-layout.ts
var EDGE_CLEARANCE_PX = 2;
function resolveHandleLayout(input) {
  const { rail, text, gutters, foldWidth, handleWidth, offset, inset } = input;
  const besideGutters = gutters !== null && !gutters.pinned && text - foldWidth - handleWidth < gutters.far;
  const anchor = besideGutters ? gutters.near : text;
  const foldOffset = besideGutters ? 0 : foldWidth;
  const edge = (gutters == null ? void 0 : gutters.pinned) ? gutters.far : 0;
  const required = edge + handleWidth + foldOffset - offset + EDGE_CLEARANCE_PX;
  return {
    textOffset: anchor - rail,
    foldOffset,
    inset: Math.min(2 * Math.ceil(required), Math.max(0, Math.ceil(required - (anchor - inset))))
  };
}

// src/platform/codemirror/handle-geometry.ts
var FOLD_INDICATOR_WIDTH_PX = 15;
var AFTER_TEXT_GAP_PX = 6;
var HANDLE_CHROME_ESTIMATE_PX = 30;
var FLIP_WINDOW_MS = 300;
var VAR_WIDTH = "--dge-handle-width";
var VAR_TEXT_OFFSET = "--dge-handle-text-offset";
var VAR_FOLD_OFFSET = "--dge-collapse-indicator-offset";
var VAR_CARD_GUTTER = "--dge-gutter-left";
var VAR_INSET = "--dge-handle-inset";
function firstTextLine(view) {
  return view.contentDOM.querySelector(":scope > .cm-line");
}
function handleGeometry(host, enabled) {
  return import_view6.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.inset = 0;
        this.previousInset = 0;
        this.insetChangedAt = -Infinity;
        this.foldWidth = FOLD_INDICATOR_WIDTH_PX;
        this.handleWidth = null;
        this.written = /* @__PURE__ */ new Map();
        this.observedSize = "";
        this.destroyed = false;
        this.request = {
          key: this,
          read: (view) => this.read(view),
          write: (measured, view) => {
            if (measured && !this.destroyed) this.write(measured, view);
          }
        };
        this.measure = () => {
          if (!this.destroyed) this.view.requestMeasure(this.request);
        };
        this.refresh = () => {
          this.handleWidth = null;
          this.foldWidth = FOLD_INDICATOR_WIDTH_PX;
          this.measure();
        };
        // Obsidian can move an editor to another document (canvas card, pop-out window) without an event.
        this.onPointerOver = () => {
          if (this.view.dom.ownerDocument !== this.measuredDocument) this.measure();
        };
        var _a, _b;
        this.measuredDocument = view.dom.ownerDocument;
        const win = this.measuredDocument.defaultView;
        this.measure();
        win == null ? void 0 : win.requestAnimationFrame(this.measure);
        view.dom.addEventListener("pointerover", this.onPointerOver, true);
        host.handleGeometryRefreshers.add(this.refresh);
        this.resizeObserver = (win == null ? void 0 : win.ResizeObserver) ? new win.ResizeObserver(() => {
          const size = `${view.scrollDOM.clientWidth}/${view.contentDOM.offsetWidth}`;
          if (size === this.observedSize) return;
          this.observedSize = size;
          this.measure();
        }) : null;
        (_a = this.resizeObserver) == null ? void 0 : _a.observe(view.scrollDOM);
        (_b = this.resizeObserver) == null ? void 0 : _b.observe(view.contentDOM);
      }
      update(update) {
        if (update.geometryChanged || update.viewportChanged || update.transactions.some((tr) => tr.reconfigured)) {
          this.measure();
        }
      }
      destroy() {
        var _a;
        this.destroyed = true;
        (_a = this.resizeObserver) == null ? void 0 : _a.disconnect();
        host.handleGeometryRefreshers.delete(this.refresh);
        const dom = this.view.dom;
        dom.removeEventListener("pointerover", this.onPointerOver, true);
        for (const name of this.written.keys()) dom.style.removeProperty(name);
        dom.removeAttribute(CARD_EDITOR_ATTR);
        dom.removeAttribute(HANDLE_INSET_ATTR);
      }
      read(view) {
        var _a, _b, _c, _d;
        this.measuredDocument = view.dom.ownerDocument;
        const line = (_a = firstTextLine(view)) == null ? void 0 : _a.getBoundingClientRect();
        const gutter2 = view.dom.querySelector(".md-dragger-gutter");
        if (!line || !gutter2) return null;
        const rail = gutter2.getBoundingClientRect();
        const rtl = view.textDirection === import_view6.Direction.RTL;
        const after = host.settings.handleGutterPosition === "right";
        const onRight = after !== rtl;
        const arrow = view.contentDOM.querySelector(".cm-fold-indicator .collapse-indicator");
        const arrowWidth = (_b = arrow == null ? void 0 : arrow.getBoundingClientRect().width) != null ? _b : 0;
        const handleWidth = renderedHandleWidth(gutter2);
        if (handleWidth > 0) this.handleWidth = handleWidth;
        const scroller = view.scrollDOM.getBoundingClientRect();
        const inCard = ((_c = view.dom.ownerDocument.defaultView) == null ? void 0 : _c.frameElement) != null;
        const { settings } = host;
        const auto = settings.autoAdjustHandlePosition && settings.handleVisibility !== "hidden" && !inCard && // Mobile handles have a real rail of their own.
        !host.isMobilePlatform() && enabled(view);
        if (!auto) {
          return {
            // Without adjustment, a handle after the text sits on its rail at the editor's edge.
            textOffset: after ? 0 : rtl ? Math.min(0, line.right - rail.right) : Math.max(0, line.left - rail.left),
            foldOffset: after ? 0 : arrowWidth,
            inset: 0,
            insetSide: "left",
            handleWidth,
            cardGutterLeft: inCard ? rail.left - scroller.left : null
          };
        }
        this.foldWidth = Math.max(this.foldWidth, arrowWidth);
        const { clientLeft, clientWidth, scrollLeft } = view.scrollDOM;
        const clipLeft = scroller.left + clientLeft - scrollLeft;
        const clipRight = clipLeft + clientWidth;
        const near = (rect) => onRight ? clipRight - rect.right : rect.left - clipLeft;
        const far = (rect) => onRight ? clipRight - rect.left : rect.right - clipLeft;
        const layout = resolveHandleLayout({
          rail: near(rail),
          text: near(line),
          gutters: otherGutters(gutter2, near, far),
          foldWidth: after ? AFTER_TEXT_GAP_PX : this.foldWidth,
          handleWidth: (_d = this.handleWidth) != null ? _d : settings.handleSize + HANDLE_CHROME_ESTIMATE_PX,
          offset: settings.handleHorizontalOffsetPx,
          inset: this.inset
        });
        return {
          // CSS moves by physical x.
          textOffset: onRight ? -layout.textOffset : layout.textOffset,
          foldOffset: layout.foldOffset,
          inset: layout.inset,
          insetSide: onRight ? "right" : "left",
          handleWidth,
          cardGutterLeft: null
        };
      }
      write(measured, view) {
        this.setVar(VAR_WIDTH, measured.handleWidth > 0 ? `${measured.handleWidth}px` : "");
        this.setVar(VAR_TEXT_OFFSET, `${measured.textOffset}px`);
        this.setVar(VAR_FOLD_OFFSET, `${measured.foldOffset}px`);
        this.setVar(VAR_CARD_GUTTER, measured.cardGutterLeft === null ? "" : `${measured.cardGutterLeft}px`);
        view.dom.toggleAttribute(CARD_EDITOR_ATTR, measured.cardGutterLeft !== null);
        const now = performance.now();
        const flipping = measured.inset < this.inset && measured.inset === this.previousInset && now - this.insetChangedAt < FLIP_WINDOW_MS;
        if (measured.inset === this.inset || flipping) return;
        this.setVar(VAR_INSET, measured.inset > 0 ? `${measured.inset}px` : "");
        if (measured.inset === 0) view.dom.removeAttribute(HANDLE_INSET_ATTR);
        else view.dom.setAttribute(HANDLE_INSET_ATTR, measured.insetSide);
        this.previousInset = this.inset;
        this.insetChangedAt = now;
        this.inset = measured.inset;
        this.measure();
      }
      setVar(name, value) {
        var _a;
        if (((_a = this.written.get(name)) != null ? _a : "") === value) return;
        this.written.set(name, value);
        if (value === "") this.view.dom.style.removeProperty(name);
        else this.view.dom.style.setProperty(name, value);
      }
    }
  );
}
function renderedHandleWidth(gutter2) {
  for (const handle of Array.from(gutter2.querySelectorAll(`.${HANDLE_CLASS}`))) {
    const { width } = handle.getBoundingClientRect();
    if (width > 0) return width;
  }
  return 0;
}
function otherGutters(own, near, far) {
  var _a;
  const container = own.parentElement;
  if (!container) return null;
  const rects = Array.from(container.querySelectorAll(":scope > .cm-gutter")).filter((gutter2) => gutter2 !== own).map((gutter2) => gutter2.getBoundingClientRect()).filter((rect) => rect.width > 0);
  if (rects.length === 0) return null;
  const position = (_a = container.ownerDocument.defaultView) == null ? void 0 : _a.getComputedStyle(container).position;
  return { near: Math.min(...rects.map(near)), far: Math.max(...rects.map(far)), pinned: position === "absolute" };
}

// src/platform/codemirror/native-block-selection.ts
function nativeBlockSelection(state, anchorBlock, tabSize) {
  const ranges = state.selection.ranges.filter((range) => !range.empty).map((range) => ({
    startLine: state.doc.lineAt(range.from).number,
    endLine: state.doc.lineAt(Math.max(range.from, range.to - 1)).number
  }));
  if (ranges.length === 0) return null;
  const selection = selectBlocksInLineRanges(state.doc, ranges, { tabSize });
  if (selection.blocks.length < 2 || !hasBlock2(selection, anchorBlock)) return null;
  return selection;
}

// src/platform/codemirror/obsidian-dragger.ts
var LIST_INDENT_UNIT = 4;
function dragHandleExtension(plugin) {
  const serviceByView = /* @__PURE__ */ new WeakMap();
  const services = /* @__PURE__ */ new Set();
  const serviceFor = (view) => {
    const existing = serviceByView.get(view);
    if (existing) return existing;
    const service = new ExternalNoteTargets({
      app: plugin.app,
      applyLiveEdits: (edits) => applyFoldPreservingCommit(plugin.app, edits),
      sourceFile: () => {
        var _a, _b;
        return (_b = (_a = view.state.field(import_obsidian2.editorInfoField, false)) == null ? void 0 : _a.file) != null ? _b : null;
      },
      source: () => ({
        doc: view.state.doc,
        tabSize: view.state.facet(import_state6.EditorState.tabSize),
        indentUnit: LIST_INDENT_UNIT
      }),
      viewForFile: (file) => getCodeMirrorViewForFile(plugin.app, file),
      elementAtPoint: (point) => view.dom.ownerDocument.elementFromPoint(point.x, point.y),
      linkContext: (element, point) => {
        var _a, _b;
        const markdownView = getMarkdownViewAtElement(plugin.app, element);
        const editor = view.dom.contains(element) ? view : markdownView && getCodeMirrorView(markdownView);
        const file = editor ? (_a = editor.state.field(import_obsidian2.editorInfoField, false)) == null ? void 0 : _a.file : null;
        const position = editor && editor.dom.contains(element) ? editor.posAtCoords(point) : null;
        const line = editor && position !== null ? editor.state.doc.lineAt(position) : null;
        return {
          file: (_b = file != null ? file : markdownView == null ? void 0 : markdownView.file) != null ? _b : null,
          linkpath: line && position !== null ? internalLinkpathAtOffset(line.text, position - line.from) : null
        };
      },
      onPartialMove: () => {
        plugin.notifyPartialDrop();
      }
    });
    serviceByView.set(view, service);
    services.add(service);
    return service;
  };
  const options = {
    // tabSize is always read live from EditorState.tabSize by the adapter.
    config: {
      tabSize: 4,
      listIndentUnit: LIST_INDENT_UNIT
    },
    listIndentWidthPx: (view) => listIndentStepPx(view),
    contentLeft: (view) => {
      var _a;
      return ((_a = firstTextLine(view)) != null ? _a : view.contentDOM).getBoundingClientRect().left;
    },
    handle: {
      render: (doc, block) => createObsidianHandle(doc, block),
      side: plugin.settings.handleGutterPosition === "right" ? "after" : "before"
    },
    // Obsidian's Live Preview renders tables as HTML widgets; clicking a
    // cell opens a transient nested CM6 editor for that cell's text. The
    // dragger must stay dormant there (no handles, no drags, no gesture
    // interception): its document is just the cell text. The predicate is
    // evaluated per render/press because the nested editor is mounted
    // detached and only becomes identifiable once attached into the
    // table widget.
    enabled: isDraggerView,
    locate: (view) => ({
      sourceLineFromInput: (input) => {
        if (!plugin.isMobilePlatform() || !plugin.isMobileDragModeEnabled()) {
          return sourceLineFromInput(view, input);
        }
        const fromHandle = sourceLineFromInput(view, input);
        if (fromHandle !== null) return fromHandle;
        const target = elementTarget(input.native);
        if (target && !view.dom.contains(target)) return null;
        return lineAtPoint(view, input.point);
      }
    }),
    externalTarget: (view) => ({
      resolveDropPosition: (point, context) => serviceFor(view).resolve(point, context)
    }),
    commit: (view) => ({
      apply: (edits) => serviceFor(view).apply(edits)
    }),
    // Per view: the port reads this editor's document at scroll time, including
    // after Obsidian moves the editor into a card iframe or a pop-out window.
    ux: (view) => ({
      gesture: () => gestureConfig(plugin),
      selectionFromInput: (input, anchorBlock) => {
        var _a, _b;
        const singleLineModifier = ((_a = input.modifiers) == null ? void 0 : _a.ctrlKey) || ((_b = input.modifiers) == null ? void 0 : _b.metaKey);
        if (singleLineModifier && anchorBlock.type === BlockType.ListItem) {
          const line = anchorBlock.lines.startLine;
          return selectOne2({
            type: anchorBlock.type,
            lines: { startLine: line, endLine: line }
          });
        }
        return nativeBlockSelection(view.state, anchorBlock, view.state.facet(import_state6.EditorState.tabSize));
      },
      modules: [
        autoScroll(
          scrollPort(() => view.dom.ownerDocument),
          () => ({
            edgeZonePx: plugin.settings.autoScrollEdgeZonePx,
            maxSpeedPx: plugin.settings.autoScrollMaxSpeedPx
          })
        )
      ]
    }),
    onChange: (result) => {
      for (const item of result.outputs) {
        if (item.type === "dropped") plugin.notifyDragDrop();
        if (item.type === "dropped" || item.type === "cancelled" || item.type === "terminal") {
          for (const service of services) service.clear();
        }
      }
    }
  };
  return [
    import_view7.EditorView.editorAttributes.of({ class: ROOT_EDITOR_CLASS }),
    presentSettingsInEditorDocument(plugin),
    handleGeometry(plugin, isDraggerView),
    ...mdDragger(options),
    dropIndicatorPaint(options),
    selectionPaint(),
    handleHover(),
    gestureShell(plugin),
    externalTargetCleanup(serviceFor, services)
  ];
}
function presentSettingsInEditorDocument(host) {
  return import_view7.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.present = () => host.settingsPresenter.presentIn(this.view.dom.ownerDocument);
        this.present();
        view.dom.addEventListener("pointerover", this.present, true);
        view.dom.addEventListener("pointerdown", this.present, true);
      }
      update() {
        this.present();
      }
      destroy() {
        this.view.dom.removeEventListener("pointerover", this.present, true);
        this.view.dom.removeEventListener("pointerdown", this.present, true);
      }
    }
  );
}
function externalTargetCleanup(serviceFor, services) {
  return import_view7.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.service = serviceFor(view);
      }
      destroy() {
        this.service.destroy();
        services.delete(this.service);
      }
    }
  );
}
function listIndentStepPx(view) {
  const win = view.dom.ownerDocument.defaultView;
  if (!win) throw new Error("Dragger: editor document has no window");
  const cs = win.getComputedStyle(view.contentDOM);
  const em = parseFloat(cs.getPropertyValue("--indent-unit")) * parseFloat(cs.getPropertyValue("--indent-size"));
  return em * parseFloat(cs.fontSize);
}
function createObsidianHandle(doc, block) {
  const handle = doc.win.createDiv();
  handle.className = HANDLE_CLASS;
  handle.setAttribute(HANDLE_KIND_ATTR, handleBlockKind(block));
  const capsule = doc.win.createDiv();
  capsule.className = "dge-handle-capsule";
  const badge = doc.win.createSpan();
  badge.className = "dge-handle-badge";
  badge.setAttribute("aria-hidden", "true");
  (0, import_obsidian2.setIcon)(badge, blockIcon(block));
  capsule.appendChild(badge);
  const core = doc.win.createSpan();
  core.className = "dge-handle-core";
  core.setAttribute("aria-hidden", "true");
  capsule.appendChild(core);
  handle.appendChild(capsule);
  return handle;
}
function isDraggerView(view) {
  return view.dom.closest(".cm-table-widget, .table-cell-wrapper") === null;
}
function gestureConfig(plugin) {
  const mobile = plugin.isMobilePlatform();
  return {
    dragArmMs: mobile ? plugin.settings.mobileDragLongPressMs : 0,
    multiSelectMs: plugin.settings.mouseRangeSelectLongPressMs,
    dragStartMoveThresholdPx: mobile ? 8 : 4,
    dragCancelMoveThresholdPx: Number.POSITIVE_INFINITY,
    multiSelectEnabled: plugin.settings.enableMultiLineSelection !== false
  };
}
function dropIndicatorPaint(options) {
  const dropIndicatorField = import_state6.StateField.define({
    create: () => import_view7.Decoration.none,
    update(deco, tr) {
      deco = deco.map(tr.changes);
      for (const effect of tr.effects) {
        if (effect.is(dragTransitionEffect)) {
          deco = dropSeamDecoration(effect.value.outputs, tr.state);
        }
      }
      return deco;
    },
    provide: (field) => import_view7.EditorView.decorations.of((view) => {
      const decorations = view.state.field(field);
      const seam = decorations.iter();
      if (!seam.value) return decorations;
      const { from } = view.lineBlockAt(seam.from);
      return from === seam.from ? decorations : import_view7.Decoration.set([seam.value.range(from)]);
    })
  });
  return [
    dropIndicatorField,
    import_view7.ViewPlugin.fromClass(
      class {
        constructor(view) {
          this.view = view;
          this.position = null;
        }
        update(update) {
          let seamMoved = false;
          for (const tr of update.transactions) {
            for (const effect of tr.effects) {
              if (effect.is(dragTransitionEffect)) {
                this.position = dropSeamState2(effect.value.outputs, update.state.doc).position;
                seamMoved = true;
              }
            }
          }
          if (seamMoved || update.geometryChanged) this.sync();
        }
        sync() {
          if (this.position === null) {
            this.removeSeamVars();
            return;
          }
          const offset = seamOffset(this.view, this.position, options);
          if (!offset) {
            this.removeSeamVars();
            return;
          }
          this.view.dom.style.setProperty("--dge-seam-left", `${offset.left}px`);
          this.view.dom.style.setProperty("--dge-seam-width", `${offset.width}px`);
        }
        removeSeamVars() {
          this.view.dom.style.removeProperty("--dge-seam-left");
          this.view.dom.style.removeProperty("--dge-seam-width");
        }
      }
    )
  ];
}
var dragSourceLinesField = import_state6.StateField.define({
  create: () => import_view7.Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(dragTransitionEffect)) {
        deco = sourceHighlightDecoration(effect.value.outputs, tr.state);
      }
    }
    return deco;
  },
  provide: (field) => import_view7.EditorView.decorations.from(field)
});
function selectionPaint() {
  return [
    dragSourceLinesField,
    import_view7.ViewPlugin.fromClass(
      class {
        constructor(view) {
          this.view = view;
          this.selectedRanges = [];
          this.indentStepSet = false;
          // Computed style is read in CodeMirror's measure phase, batched
          // with its own geometry reads; the write lands after all reads.
          this.indentStepMeasure = {
            key: this,
            read: (view) => `${listIndentStepPx(view)}px`,
            write: (step, view) => view.dom.style.setProperty("--dge-list-indent-step", step)
          };
        }
        update(update) {
          for (const tr of update.transactions) {
            for (const effect of tr.effects) {
              if (effect.is(dragTransitionEffect)) {
                const outputs = effect.value.outputs;
                const sourceDoc = dragSelectionDoc2(outputs);
                if (sourceDoc !== null && sourceDoc !== update.state.doc) continue;
                const selection = selectionFromOutputs2(outputs);
                this.selectedRanges = selectionLineRanges2(
                  update.state.doc.lines,
                  selection != null ? selection : { blocks: [] }
                );
              }
            }
          }
          if (!this.indentStepSet || update.geometryChanged) {
            this.indentStepSet = true;
            this.view.requestMeasure(this.indentStepMeasure);
          }
          this.syncSelectedHandles();
        }
        destroy() {
          this.selectedRanges = [];
          this.syncSelectedHandles();
          this.view.dom.style.removeProperty("--dge-list-indent-step");
        }
        syncSelectedHandles() {
          const handles = Array.from(this.view.dom.querySelectorAll(`.${HANDLE_CLASS}[data-block-start]`));
          for (const handle of handles) {
            const line = Number(handle.getAttribute("data-block-start"));
            handle.classList.toggle(
              "is-selected",
              Number.isInteger(line) && isLineNumberInRanges2(line, this.selectedRanges)
            );
          }
        }
      }
    )
  ];
}
function handleHover() {
  return import_view7.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.visible = null;
        this.onMove = (e) => {
          if (!isDraggerView(this.view)) {
            this.setVisible(null);
            return;
          }
          if (this.view.dom.ownerDocument.body.classList.contains(DRAGGING_BODY_CLASS)) {
            this.setVisible(null);
            return;
          }
          const line = lineAtPoint(this.view, { x: e.clientX, y: e.clientY });
          if (line === null) {
            this.setVisible(null);
            return;
          }
          const block = detectBlock2(this.view.state.doc, line, {
            tabSize: this.view.state.facet(import_state6.EditorState.tabSize)
          });
          if (!block) {
            this.setVisible(null);
            return;
          }
          const handle = this.view.dom.querySelector(
            `.${HANDLE_CLASS}[data-block-start="${block.lines.startLine}"]`
          );
          this.setVisible(handle);
        };
        this.onLeave = () => this.setVisible(null);
        this.view.dom.addEventListener("pointermove", this.onMove);
        this.view.dom.addEventListener("pointerleave", this.onLeave);
      }
      destroy() {
        this.view.dom.removeEventListener("pointermove", this.onMove);
        this.view.dom.removeEventListener("pointerleave", this.onLeave);
        this.setVisible(null);
      }
      setVisible(handle) {
        var _a;
        if (this.visible === handle) return;
        (_a = this.visible) == null ? void 0 : _a.classList.remove("is-visible");
        this.visible = handle;
        handle == null ? void 0 : handle.classList.add("is-visible");
      }
    }
  );
}
function gestureShell(plugin) {
  return import_view7.ViewPlugin.fromClass(
    class {
      constructor(view) {
        this.view = view;
        this.lastPress = null;
        this.lockedDocument = null;
        this.onPointerDown = (e) => {
          var _a;
          if (!isDraggerView(this.view)) return;
          this.lastPress = {
            event: e,
            onHandle: ((_a = elementTarget(e)) == null ? void 0 : _a.closest(`.${HANDLE_CLASS}`)) != null
          };
          const handlePress = this.lastPress.onHandle && e.button === 0 && e.pointerType === "mouse";
          if (handlePress) {
            e.preventDefault();
            this.view.focus();
          } else if (plugin.isMobilePlatform() && plugin.isMobileDragModeEnabled()) {
            e.preventDefault();
          }
        };
        this.onTouchMove = (e) => {
          e.preventDefault();
        };
        this.onContextMenu = (e) => {
          var _a;
          if (!isDraggerView(this.view)) return;
          if (plugin.isMobilePlatform()) {
            if (plugin.isMobileDragModeEnabled()) e.preventDefault();
            return;
          }
          const handle = (_a = elementTarget(e)) == null ? void 0 : _a.closest(`.${HANDLE_CLASS}[data-block-start]`);
          if (!handle) return;
          e.preventDefault();
          e.stopPropagation();
          if (e.pointerType === "touch") return;
          this.lastPress = null;
          plugin.openBlockMenu(this.view, e, Number(handle.getAttribute("data-block-start")));
        };
        this.view.dom.addEventListener("pointerdown", this.onPointerDown, true);
        this.view.dom.addEventListener("contextmenu", this.onContextMenu, true);
      }
      update(update) {
        for (const tr of update.transactions) {
          for (const effect of tr.effects) {
            if (effect.is(dragTransitionEffect)) this.consume(effect.value.outputs);
          }
        }
      }
      destroy() {
        this.setLock(false);
        this.view.dom.ownerDocument.body.classList.remove(DRAGGING_BODY_CLASS);
        this.view.dom.ownerDocument.body.classList.remove(DRAGGING_COPY_BODY_CLASS);
        this.view.dom.removeEventListener("pointerdown", this.onPointerDown, true);
        this.view.dom.removeEventListener("contextmenu", this.onContextMenu, true);
      }
      consume(outputs) {
        var _a, _b;
        for (const output of outputs) {
          if (output.type === "state_changed") {
            const t2 = output.state.type;
            this.setLock(t2 !== "idle");
            this.view.dom.ownerDocument.body.classList.toggle(DRAGGING_BODY_CLASS, t2 === "dragging");
            if (t2 !== "dragging") {
              this.view.dom.ownerDocument.body.classList.remove(DRAGGING_COPY_BODY_CLASS);
            }
          }
          if (output.type === "drag_over") {
            this.view.dom.ownerDocument.body.classList.toggle(
              DRAGGING_COPY_BODY_CLASS,
              output.drop.mode === "copy"
            );
          }
          if (output.type === "cancelled" && output.reason === "press_cancelled") {
            const press = this.lastPress;
            this.lastPress = null;
            const startLine = (_b = (_a = output.selection) == null ? void 0 : _a.blocks[0]) == null ? void 0 : _b.lines.startLine;
            if (press && press.onHandle && typeof startLine === "number") {
              const { clientX, clientY } = press.event;
              window.requestAnimationFrame(() => {
                plugin.openBlockMenu(this.view, { clientX, clientY }, startLine);
              });
            }
          }
          if (output.type === "dropped" || output.type === "terminal" || output.type === "cancelled") {
            this.lastPress = null;
            this.view.dom.ownerDocument.body.classList.remove(DRAGGING_COPY_BODY_CLASS);
          }
        }
      }
      setLock(locked) {
        if (locked === (this.lockedDocument !== null)) return;
        if (locked) {
          const doc = this.view.dom.ownerDocument;
          doc.body.classList.add(MOBILE_GESTURE_LOCK_CLASS);
          doc.addEventListener("touchmove", this.onTouchMove, { capture: true, passive: false });
          this.lockedDocument = doc;
        } else if (this.lockedDocument !== null) {
          this.lockedDocument.body.classList.remove(MOBILE_GESTURE_LOCK_CLASS);
          this.lockedDocument.removeEventListener("touchmove", this.onTouchMove, true);
          this.lockedDocument = null;
        }
      }
    }
  );
}

// src/plugin/settings.ts
var import_obsidian3 = require("obsidian");

// src/plugin/i18n/index.ts
var obsidian = __toESM(require("obsidian"));

// src/plugin/i18n/en.ts
var en = {
  partialNoteDrop: "Blocks were saved to the destination. The source changed during the move and was left intact.",
  // Block menu
  blockMenuParagraph: "Paragraph",
  blockMenuHeading: "Heading",
  blockMenuList: "List",
  blockMenuBulletList: "Bullet list",
  blockMenuNumberedList: "Numbered list",
  blockMenuTaskList: "Task list",
  blockMenuQuote: "Quote",
  blockMenuCallout: "Callout",
  blockMenuCalloutNote: "Note",
  blockMenuCalloutAbstract: "Abstract",
  blockMenuCalloutInfo: "Info",
  blockMenuCalloutTodo: "Todo",
  blockMenuCalloutTip: "Tip",
  blockMenuCalloutSuccess: "Success",
  blockMenuCalloutQuestion: "Question",
  blockMenuCalloutWarning: "Warning",
  blockMenuCalloutFailure: "Failure",
  blockMenuCalloutDanger: "Danger",
  blockMenuCalloutBug: "Bug",
  blockMenuCalloutExample: "Example",
  blockMenuCalloutQuote: "Quote",
  blockMenuCustom: "Custom",
  blockMenuCodeBlock: "Code block",
  blockMenuMathBlock: "Math block",
  blockMenuMermaid: "Mermaid diagram",
  blockMenuComment: "Comment",
  blockMenuCopyLink: "Copy block link",
  blockMenuCopy: "Copy block",
  blockMenuCut: "Cut block",
  blockMenuDelete: "Delete block",
  blockMenuBack: "Back",
  blockMenuConversionFailed: "Unable to change block type.",
  blockMenuCopyLinkFailed: "Unable to copy block link.",
  blockMenuCopyLinkSuccess: "Copied block link",
  blockMenuCopyFailed: "Unable to copy block.",
  blockMenuCutFailed: "Unable to cut block.",
  blockMenuDeleteFailed: "Unable to delete block.",
  headingAppearance: "Appearance",
  headingBehavior: "Behavior",
  headingBlockMenu: "Popup menu",
  headingBlockConversions: "Block type conversions",
  headingBlockActions: "Block actions",
  actionCopyLinkDesc: 'Show "Copy block link" at the bottom of the popup menu',
  actionCopyDesc: 'Show "Copy block" at the bottom of the popup menu',
  actionCutDesc: 'Show "Cut block" at the bottom of the popup menu',
  actionDeleteDesc: 'Show "Delete block" at the bottom of the popup menu',
  customBlockStylesAdd: "Add custom style",
  customStyleLabel: "Label",
  customStyleLabelDesc: "Display name in the handle popup menu",
  customStyleIcon: "Icon",
  customStyleIconDesc: "Click the icon button to choose or type an icon identifier",
  customStyleChooseIcon: "Choose icon",
  customStyleTemplate: "Template",
  customStyleTemplateDesc: "Markdown template containing ${content} and optional ${var} tokens",
  customStyleTemplateRequired: "The template must contain ${content}.",
  customStyleVariables: "Variables",
  customStyleVariableName: "Name",
  customStyleVariableValue: "Value",
  customStyleAddVariable: "Add variable",
  customStyleRemoveVariable: "Remove variable",
  customStyleInvalidVariables: "Use unique variable names with letters, numbers, underscores or hyphens. The name content is reserved.",
  customStyleLinePrefix: "Line prefix",
  customStyleLinePrefixDesc: 'Optional prefix applied to each line of content (e.g. "> " for callouts)',
  customStyleLinePrefixPlaceholder: 'Optional, e.g. "> " for callouts',
  customStyleModalTitleNew: "New custom block style",
  customStyleModalTitleEdit: "Edit custom block style",
  customStyleSave: "Save",
  customStyleCancel: "Cancel",
  handleColor: "Handle color",
  handleColorDesc: "Follow theme accent or pick a custom color",
  optionTheme: "Theme",
  optionCustom: "Custom",
  handleVisibility: "Handle visibility",
  handleVisibilityDesc: "Control how drag handles are displayed",
  optionHover: "Hover",
  optionAlways: "Always",
  optionHidden: "Hidden",
  selectionVisualStyle: "Block selection visual style",
  selectionVisualStyleDesc: "Shared highlight style",
  optionBlockSelectionVisualOutline: "Outline only",
  optionBlockSelectionVisualSubtle: "Subtle highlight",
  optionBlockSelectionVisualFilled: "Filled highlight",
  enableBlockSelectionHighlight: "Block selection highlight",
  enableBlockSelectionHighlightDesc: "Highlight the block being dragged",
  handleIcon: "Handle icon",
  handleIconDesc: "Choose the icon style for drag handles",
  enableHandleCapsule: "Capsule handle",
  enableHandleCapsuleDesc: "Show the capsule background and block type badge around the handle",
  customHandleIcon: "Custom handle icon",
  customHandleIconSearch: "Search icons\u2026",
  iconDot: "\u25CF dot",
  iconGripDots: "\u283F grip dots",
  iconGripLines: "\u2630 grip lines",
  iconSquare: "\u25A0 square",
  handleSize: "Handle size",
  handleSizeDesc: "Adjust the size of drag handles (px)",
  handleOffset: "Handle horizontal offset",
  handleOffsetDesc: "Negative = left, positive = right",
  handleGutterPosition: "Handle gutter side",
  handleGutterPositionDesc: "Show the handle gutter on the left or right side of the editor",
  optionLeft: "Left",
  optionRight: "Right",
  indicatorColor: "Indicator color",
  indicatorColorDesc: "Follow theme accent or pick a custom color",
  multiLineSelection: "Multi-line selection",
  multiLineSelectionDesc: "Disable to keep single-block drag only",
  mobileDragLongPressMs: "Mobile drag arm duration",
  mobileDragLongPressMsDesc: "On mobile (drag mode on), hold this long before a press can start a drag (ms)",
  mouseRangeSelectLongPressMs: "Multi-select long-press duration",
  mouseRangeSelectLongPressMsDesc: "Hold a handle (or a row in mobile drag mode) this long to enter multi-block selection (ms)",
  autoScrollEdgeZonePx: "Auto-scroll edge zone",
  autoScrollEdgeZonePxDesc: "Distance from viewport edge to trigger auto-scroll while dragging (px)",
  autoScrollMaxSpeedPx: "Auto-scroll max speed",
  autoScrollMaxSpeedPxDesc: "Maximum pixels scrolled per frame during auto-scroll",
  disableMobileDragModeAfterDrop: "Disable drag mode after move",
  disableMobileDragModeAfterDropDesc: "On mobile, automatically exit drag mode after a block is moved successfully",
  mobileTextLongPressDrag: "Mobile text long-press drag",
  mobileTextLongPressDragDesc: "On mobile, long-press a text line or rendered block content to drag the current block directly without using the left handle",
  optionMobileDragModeToggleViewAction: "View actions",
  // Dragger Enhanced
  listMoveUp: "Move up",
  listMoveDown: "Move down",
  listMoveTop: "Move to top of group",
  listMoveBottom: "Move to bottom of group",
  listSortAsc: "Sort ascending",
  listSortDesc: "Sort descending",
  listReverse: "Reverse order",
  listReorderUnchanged: "The list is already in this order.",
  listReorderFailed: "Unable to reorder the list. The note may have changed since the menu was opened.",
  commandChangeBlockType: "Change current block type",
  commandToggleMobileDragMode: "Toggle mobile drag mode",
  mobileDragModeOn: "Drag mode enabled",
  mobileDragModeOff: "Drag mode disabled",
  displayLanguage: "Language / \u8868\u793A\u8A00\u8A9E",
  displayLanguageDesc: "Language of the settings, menus and notices",
  optionLanguageAuto: "Follow Obsidian",
  autoAdjustHandlePosition: "Adjust position automatically",
  autoAdjustHandlePositionDesc: "When the margin is too narrow, moves the text in slightly so handles are neither cut off nor drawn over line numbers",
  handleOpacity: "Opacity",
  handleOpacityDesc: "0% is invisible, 100% is fully opaque",
  handleHoverOpacity: "Opacity on hover",
  handleHoverOpacityDesc: "Opacity while the pointer is over a handle (0\u2013100%)",
  showBlockTypeIcon: "Block type icon",
  showBlockTypeIconDesc: "Show an icon for the block type, such as heading or list, on the handle",
  headingHandleTargets: "Blocks with handles",
  listOnlyMode: "Lists only",
  listOnlyModeDesc: "Show handles on bulleted, numbered and task lists only. The toggles below are ignored while this is on",
  kindParagraph: "Paragraphs",
  kindHeading: "Headings",
  kindBullet: "Bulleted lists",
  kindOrdered: "Numbered lists",
  kindTask: "Task lists",
  kindQuote: "Quotes",
  kindCode: "Code blocks",
  kindTable: "Tables",
  kindCallout: "Callouts",
  kindOther: "Other (math, comments, horizontal rules)"
};

// src/plugin/i18n/zh-cn.ts
var zhCn = {
  partialNoteDrop: "\u5185\u5BB9\u5757\u5DF2\u4FDD\u5B58\u5230\u76EE\u6807\u7B14\u8BB0\u3002\u6E90\u7B14\u8BB0\u5728\u79FB\u52A8\u671F\u95F4\u53D1\u751F\u53D8\u5316\uFF0C\u63D2\u4EF6\u672A\u5220\u9664\u5176\u4E2D\u7684\u5185\u5BB9\u5757\u3002",
  // Block menu
  blockMenuParagraph: "\u6BB5\u843D",
  blockMenuHeading: "\u6807\u9898",
  blockMenuList: "\u5217\u8868",
  blockMenuBulletList: "\u65E0\u5E8F\u5217\u8868",
  blockMenuNumberedList: "\u6709\u5E8F\u5217\u8868",
  blockMenuTaskList: "\u4EFB\u52A1\u5217\u8868",
  blockMenuQuote: "\u5F15\u7528",
  blockMenuCallout: "\u6807\u6CE8",
  blockMenuCalloutNote: "\u7B14\u8BB0",
  blockMenuCalloutAbstract: "\u6458\u8981",
  blockMenuCalloutInfo: "\u4FE1\u606F",
  blockMenuCalloutTodo: "\u5F85\u529E",
  blockMenuCalloutTip: "\u63D0\u793A",
  blockMenuCalloutSuccess: "\u6210\u529F",
  blockMenuCalloutQuestion: "\u7591\u95EE",
  blockMenuCalloutWarning: "\u8B66\u544A",
  blockMenuCalloutFailure: "\u5931\u8D25",
  blockMenuCalloutDanger: "\u5371\u9669",
  blockMenuCalloutBug: "\u7F3A\u9677",
  blockMenuCalloutExample: "\u793A\u4F8B",
  blockMenuCalloutQuote: "\u5F15\u7528",
  blockMenuCustom: "\u81EA\u5B9A\u4E49",
  blockMenuCodeBlock: "\u4EE3\u7801\u5757",
  blockMenuMathBlock: "\u516C\u5F0F\u5757",
  blockMenuMermaid: "Mermaid \u56FE\u8868",
  blockMenuComment: "\u6CE8\u91CA",
  blockMenuCopyLink: "\u590D\u5236\u5757\u94FE\u63A5",
  blockMenuCopy: "\u590D\u5236\u5757",
  blockMenuCut: "\u526A\u5207\u5757",
  blockMenuDelete: "\u5220\u9664\u5757",
  blockMenuBack: "\u8FD4\u56DE",
  blockMenuConversionFailed: "\u65E0\u6CD5\u66F4\u6539\u5757\u7C7B\u578B\u3002",
  blockMenuCopyLinkFailed: "\u65E0\u6CD5\u590D\u5236\u5757\u94FE\u63A5\u3002",
  blockMenuCopyLinkSuccess: "\u5DF2\u590D\u5236\u5757\u94FE\u63A5",
  blockMenuCopyFailed: "\u65E0\u6CD5\u590D\u5236\u5757\u3002",
  blockMenuCutFailed: "\u65E0\u6CD5\u526A\u5207\u5757\u3002",
  blockMenuDeleteFailed: "\u65E0\u6CD5\u5220\u9664\u5757\u3002",
  // Headings
  headingAppearance: "\u5916\u89C2",
  headingBehavior: "\u884C\u4E3A",
  headingBlockMenu: "\u5F39\u51FA\u83DC\u5355",
  headingBlockConversions: "\u5757\u7C7B\u578B\u5207\u6362",
  headingBlockActions: "\u5757\u64CD\u4F5C",
  actionCopyLinkDesc: "\u5728\u5F39\u51FA\u83DC\u5355\u5E95\u90E8\u663E\u793A\u201C\u590D\u5236\u5757\u94FE\u63A5\u201D",
  actionCopyDesc: "\u5728\u5F39\u51FA\u83DC\u5355\u5E95\u90E8\u663E\u793A\u201C\u590D\u5236\u5757\u201D",
  actionCutDesc: "\u5728\u5F39\u51FA\u83DC\u5355\u5E95\u90E8\u663E\u793A\u201C\u526A\u5207\u5757\u201D",
  actionDeleteDesc: "\u5728\u5F39\u51FA\u83DC\u5355\u5E95\u90E8\u663E\u793A\u201C\u5220\u9664\u5757\u201D",
  customBlockStylesAdd: "\u6DFB\u52A0\u81EA\u5B9A\u4E49\u6837\u5F0F",
  customStyleLabel: "\u6837\u5F0F\u540D\u79F0",
  customStyleLabelDesc: "\u5728\u624B\u67C4\u5F39\u51FA\u83DC\u5355\u4E2D\u663E\u793A\u7684\u540D\u79F0",
  customStyleIcon: "\u56FE\u6807",
  customStyleIconDesc: "\u70B9\u51FB\u56FE\u6807\u6309\u94AE\u9009\u62E9\u6216\u8F93\u5165\u56FE\u6807\u6807\u8BC6\u7B26",
  customStyleChooseIcon: "\u9009\u62E9\u56FE\u6807",
  customStyleTemplate: "\u6A21\u677F",
  customStyleTemplateDesc: "Markdown \u6A21\u677F\uFF0C\u9700\u5305\u542B ${content}\uFF0C\u53EF\u9009 ${var} \u53D8\u91CF",
  customStyleTemplateRequired: "\u6A21\u677F\u5FC5\u987B\u5305\u542B ${content}\u3002",
  customStyleVariables: "\u53D8\u91CF",
  customStyleVariableName: "\u540D\u79F0",
  customStyleVariableValue: "\u503C",
  customStyleAddVariable: "\u6DFB\u52A0\u53D8\u91CF",
  customStyleRemoveVariable: "\u5220\u9664\u53D8\u91CF",
  customStyleInvalidVariables: "\u53D8\u91CF\u540D\u79F0\u4E0D\u80FD\u91CD\u590D\uFF0C\u53EA\u80FD\u4F7F\u7528\u82F1\u6587\u5B57\u6BCD\u3001\u6570\u5B57\u3001\u4E0B\u5212\u7EBF\u6216\u8FDE\u5B57\u7B26\uFF1Bcontent \u4E3A\u4FDD\u7559\u540D\u79F0\u3002",
  customStyleLinePrefix: "\u9010\u884C\u524D\u7F00",
  customStyleLinePrefixDesc: "\u53EF\u9009\uFF0C\u4E3A\u6BCF\u884C\u6B63\u6587\u9644\u52A0\u7684\u524D\u7F00\uFF08\u5982\u5F15\u7528\u6216 Callout \u7684 > \uFF09",
  customStyleLinePrefixPlaceholder: "\u53EF\u9009\uFF0C\u4F8B\u5982\u6807\u6CE8\u5757\u7684\u300C> \u300D",
  customStyleModalTitleNew: "\u65B0\u5EFA\u81EA\u5B9A\u4E49\u5757\u6837\u5F0F",
  customStyleModalTitleEdit: "\u7F16\u8F91\u81EA\u5B9A\u4E49\u5757\u6837\u5F0F",
  customStyleSave: "\u4FDD\u5B58",
  customStyleCancel: "\u53D6\u6D88",
  // Handle color
  handleColor: "\u624B\u67C4\u989C\u8272",
  handleColorDesc: "\u8DDF\u968F\u4E3B\u9898\u5F3A\u8C03\u8272\u6216\u81EA\u5B9A\u4E49\u989C\u8272",
  optionTheme: "\u8DDF\u968F\u4E3B\u9898\u8272",
  optionCustom: "\u81EA\u5B9A\u4E49",
  // Handle visibility
  handleVisibility: "\u624B\u67C4\u663E\u793A\u6A21\u5F0F",
  handleVisibilityDesc: "\u63A7\u5236\u62D6\u62FD\u624B\u67C4\u7684\u663E\u793A\u65B9\u5F0F",
  optionHover: "\u60AC\u505C\u663E\u793A",
  optionAlways: "\u59CB\u7EC8\u663E\u793A",
  optionHidden: "\u9690\u85CF",
  selectionVisualStyle: "\u62D6\u62FD\u6E90\u89C6\u89C9\u6837\u5F0F",
  selectionVisualStyleDesc: "\u7EDF\u4E00\u9AD8\u4EAE\u6837\u5F0F",
  optionBlockSelectionVisualOutline: "\u7EAF\u8FB9\u6846",
  optionBlockSelectionVisualSubtle: "\u7B80\u7EA6\u9AD8\u4EAE",
  optionBlockSelectionVisualFilled: "\u80CC\u666F\u589E\u5F3A",
  enableBlockSelectionHighlight: "\u62D6\u62FD\u6E90\u9AD8\u4EAE",
  enableBlockSelectionHighlightDesc: "\u9AD8\u4EAE\u88AB\u62D6\u52A8\u7684\u6E90\u5757",
  // Handle icon
  handleIcon: "\u624B\u67C4\u56FE\u6807",
  handleIconDesc: "\u9009\u62E9\u62D6\u62FD\u624B\u67C4\u7684\u56FE\u6807\u6837\u5F0F",
  enableHandleCapsule: "\u80F6\u56CA\u624B\u67C4",
  enableHandleCapsuleDesc: "\u5728\u624B\u67C4\u5916\u663E\u793A\u80F6\u56CA\u80CC\u666F\u548C\u5757\u7C7B\u578B\u5FBD\u6807",
  customHandleIcon: "\u81EA\u5B9A\u4E49\u624B\u67C4\u56FE\u6807",
  customHandleIconSearch: "\u641C\u7D22\u56FE\u6807\u2026",
  iconDot: "\u25CF \u5706\u70B9",
  iconGripDots: "\u283F \u516D\u70B9\u6293\u624B",
  iconGripLines: "\u2630 \u4E09\u6A2A\u7EBF",
  iconSquare: "\u25A0 \u65B9\u5757",
  // Handle size
  handleSize: "\u624B\u67C4\u5927\u5C0F",
  handleSizeDesc: "\u8C03\u6574\u62D6\u62FD\u624B\u67C4\u7684\u5927\u5C0F\uFF08\u50CF\u7D20\uFF09",
  // Handle offset
  handleOffset: "\u624B\u67C4\u6A2A\u5411\u4F4D\u7F6E",
  handleOffsetDesc: "\u5411\u5DE6\u4E3A\u8D1F\u503C\uFF0C\u5411\u53F3\u4E3A\u6B63\u503C",
  handleGutterPosition: "\u624B\u67C4\u6240\u5728\u4FA7",
  handleGutterPositionDesc: "\u63A7\u5236\u624B\u67C4 gutter \u663E\u793A\u5728\u7F16\u8F91\u5668\u5DE6\u4FA7\u8FD8\u662F\u53F3\u4FA7",
  optionLeft: "\u5DE6\u4FA7",
  optionRight: "\u53F3\u4FA7",
  // Indicator color
  indicatorColor: "\u6307\u793A\u5668\u989C\u8272",
  indicatorColorDesc: "\u8DDF\u968F\u4E3B\u9898\u5F3A\u8C03\u8272\u6216\u81EA\u5B9A\u4E49\u989C\u8272",
  // Multi-line selection
  multiLineSelection: "\u591A\u884C\u9009\u53D6",
  multiLineSelectionDesc: "\u5173\u95ED\u540E\u4EC5\u4FDD\u7559\u5355\u5757\u62D6\u62FD\uFF0C\u4E0D\u8FDB\u5165\u591A\u884C\u9009\u53D6\u6D41\u7A0B",
  mobileDragLongPressMs: "\u79FB\u52A8\u7AEF\u62D6\u62FD\u5C31\u7EEA\u65F6\u957F",
  mobileDragLongPressMsDesc: "\u79FB\u52A8\u7AEF\uFF08\u62D6\u62FD\u6A21\u5F0F\u5F00\u542F\u65F6\uFF09\u6309\u4F4F\u591A\u4E45\u540E\u53EF\u4EE5\u5F00\u59CB\u62D6\u62FD\uFF08\u6BEB\u79D2\uFF09",
  mouseRangeSelectLongPressMs: "\u591A\u9009\u957F\u6309\u65F6\u957F",
  mouseRangeSelectLongPressMsDesc: "\u6309\u4F4F\u624B\u67C4\uFF08\u6216\u79FB\u52A8\u7AEF\u62D6\u62FD\u6A21\u5F0F\u4E0B\u7684\u884C\uFF09\u591A\u4E45\u540E\u8FDB\u5165\u591A\u5757\u9009\u62E9\uFF08\u6BEB\u79D2\uFF09",
  autoScrollEdgeZonePx: "\u81EA\u52A8\u6EDA\u52A8\u89E6\u53D1\u8DDD\u79BB",
  autoScrollEdgeZonePxDesc: "\u62D6\u62FD\u65F6\u6307\u9488\u8DDD\u79BB\u89C6\u53E3\u8FB9\u7F18\u591A\u5C11\u50CF\u7D20\u5F00\u59CB\u81EA\u52A8\u6EDA\u52A8",
  autoScrollMaxSpeedPx: "\u81EA\u52A8\u6EDA\u52A8\u6700\u5927\u901F\u5EA6",
  autoScrollMaxSpeedPxDesc: "\u81EA\u52A8\u6EDA\u52A8\u6BCF\u5E27\u6700\u5927\u6EDA\u52A8\u50CF\u7D20\u6570",
  disableMobileDragModeAfterDrop: "\u79FB\u52A8\u540E\u5173\u95ED\u62D6\u62FD\u6A21\u5F0F",
  disableMobileDragModeAfterDropDesc: "\u5F00\u542F\u540E\uFF0C\u79FB\u52A8\u7AEF\u6BCF\u6B21\u6210\u529F\u79FB\u52A8\u6587\u672C\u5757\u540E\u4F1A\u81EA\u52A8\u9000\u51FA\u62D6\u62FD\u6A21\u5F0F",
  mobileTextLongPressDrag: "\u79FB\u52A8\u7AEF\u6587\u672C\u957F\u6309\u62D6\u62FD",
  mobileTextLongPressDragDesc: "\u79FB\u52A8\u7AEF\u5728\u6587\u672C\u6574\u884C\u6216\u5757\u5185\u5BB9\u533A\u57DF\u957F\u6309\u53EF\u76F4\u63A5\u62D6\u62FD\u5F53\u524D\u5757\uFF0C\u65E0\u9700\u5DE6\u4FA7\u624B\u67C4",
  optionMobileDragModeToggleViewAction: "\u89C6\u56FE\u64CD\u4F5C\u680F",
  // Dragger Enhanced
  listMoveUp: "\u4E0A\u79FB",
  listMoveDown: "\u4E0B\u79FB",
  listMoveTop: "\u79FB\u5230\u672C\u7EC4\u5F00\u5934",
  listMoveBottom: "\u79FB\u5230\u672C\u7EC4\u672B\u5C3E",
  listSortAsc: "\u5347\u5E8F\u6392\u5217",
  listSortDesc: "\u964D\u5E8F\u6392\u5217",
  listReverse: "\u53CD\u8F6C\u987A\u5E8F",
  listReorderUnchanged: "\u5217\u8868\u5DF2\u6309\u6B64\u987A\u5E8F\u6392\u5217\u3002",
  listReorderFailed: "\u65E0\u6CD5\u91CD\u65B0\u6392\u5217\u5217\u8868\u3002\u6253\u5F00\u83DC\u5355\u540E\u7B14\u8BB0\u53EF\u80FD\u5DF2\u66F4\u6539\u3002",
  commandChangeBlockType: "\u66F4\u6539\u5F53\u524D\u5757\u7C7B\u578B",
  commandToggleMobileDragMode: "\u5207\u6362\u79FB\u52A8\u7AEF\u62D6\u62FD\u6A21\u5F0F",
  mobileDragModeOn: "\u62D6\u62FD\u6A21\u5F0F\u5DF2\u5F00\u542F",
  mobileDragModeOff: "\u62D6\u62FD\u6A21\u5F0F\u5DF2\u5173\u95ED",
  displayLanguage: "\u663E\u793A\u8BED\u8A00 / Language",
  displayLanguageDesc: "\u8BBE\u7F6E\u3001\u83DC\u5355\u548C\u901A\u77E5\u4F7F\u7528\u7684\u8BED\u8A00",
  optionLanguageAuto: "\u8DDF\u968F Obsidian",
  autoAdjustHandlePosition: "\u81EA\u52A8\u8C03\u6574\u4F4D\u7F6E",
  autoAdjustHandlePositionDesc: "\u8FB9\u8DDD\u4E0D\u8DB3\u65F6\u5C06\u6B63\u6587\u7565\u5FAE\u5185\u79FB\uFF0C\u907F\u514D\u624B\u67C4\u88AB\u88C1\u5207\u6216\u906E\u6321\u884C\u53F7",
  handleOpacity: "\u4E0D\u900F\u660E\u5EA6",
  handleOpacityDesc: "0% \u4E3A\u4E0D\u53EF\u89C1\uFF0C100% \u4E3A\u5B8C\u5168\u4E0D\u900F\u660E",
  handleHoverOpacity: "\u60AC\u505C\u65F6\u7684\u4E0D\u900F\u660E\u5EA6",
  handleHoverOpacityDesc: "\u6307\u9488\u4F4D\u4E8E\u624B\u67C4\u4E0A\u65F6\u7684\u4E0D\u900F\u660E\u5EA6\uFF080\u2013100%\uFF09",
  showBlockTypeIcon: "\u5757\u7C7B\u578B\u56FE\u6807",
  showBlockTypeIconDesc: "\u5728\u624B\u67C4\u4E0A\u663E\u793A\u6807\u9898\u3001\u5217\u8868\u7B49\u5757\u7C7B\u578B\u56FE\u6807",
  headingHandleTargets: "\u663E\u793A\u624B\u67C4\u7684\u5757",
  listOnlyMode: "\u4EC5\u5217\u8868\u6A21\u5F0F",
  listOnlyModeDesc: "\u4EC5\u5728\u65E0\u5E8F\u3001\u6709\u5E8F\u548C\u4EFB\u52A1\u5217\u8868\u4E0A\u663E\u793A\u624B\u67C4\u3002\u5F00\u542F\u65F6\u5FFD\u7565\u4E0B\u65B9\u7684\u5355\u72EC\u8BBE\u7F6E",
  kindParagraph: "\u6BB5\u843D",
  kindHeading: "\u6807\u9898",
  kindBullet: "\u65E0\u5E8F\u5217\u8868",
  kindOrdered: "\u6709\u5E8F\u5217\u8868",
  kindTask: "\u4EFB\u52A1\u5217\u8868",
  kindQuote: "\u5F15\u7528",
  kindCode: "\u4EE3\u7801\u5757",
  kindTable: "\u8868\u683C",
  kindCallout: "\u6807\u6CE8",
  kindOther: "\u5176\u4ED6\uFF08\u516C\u5F0F\u3001\u6CE8\u91CA\u3001\u5206\u9694\u7EBF\uFF09"
};

// src/plugin/i18n/ru.ts
var ru = {
  partialNoteDrop: "\u0411\u043B\u043E\u043A\u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B \u0432 \u0446\u0435\u043B\u0435\u0432\u043E\u0439 \u0437\u0430\u043C\u0435\u0442\u043A\u0435. \u0418\u0441\u0445\u043E\u0434\u043D\u0430\u044F \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0435\u0440\u0435\u043D\u043E\u0441\u0430 \u0438 \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u043D\u0435\u0442\u0440\u043E\u043D\u0443\u0442\u043E\u0439.",
  // Block menu
  blockMenuParagraph: "\u0410\u0431\u0437\u0430\u0446",
  blockMenuHeading: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
  blockMenuList: "\u0421\u043F\u0438\u0441\u043E\u043A",
  blockMenuBulletList: "\u041C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A",
  blockMenuNumberedList: "\u041D\u0443\u043C\u0435\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A",
  blockMenuTaskList: "\u0421\u043F\u0438\u0441\u043E\u043A \u0437\u0430\u0434\u0430\u0447",
  blockMenuQuote: "\u0426\u0438\u0442\u0430\u0442\u0430",
  blockMenuCallout: "\u0412\u044B\u043D\u043E\u0441\u043A\u0430",
  blockMenuCalloutNote: "\u0417\u0430\u043C\u0435\u0442\u043A\u0430",
  blockMenuCalloutAbstract: "\u0410\u043D\u043D\u043E\u0442\u0430\u0446\u0438\u044F",
  blockMenuCalloutInfo: "\u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F",
  blockMenuCalloutTodo: "\u0417\u0430\u0434\u0430\u0447\u0438",
  blockMenuCalloutTip: "\u0421\u043E\u0432\u0435\u0442",
  blockMenuCalloutSuccess: "\u0423\u0441\u043F\u0435\u0445",
  blockMenuCalloutQuestion: "\u0412\u043E\u043F\u0440\u043E\u0441",
  blockMenuCalloutWarning: "\u041F\u0440\u0435\u0434\u0443\u043F\u0440\u0435\u0436\u0434\u0435\u043D\u0438\u0435",
  blockMenuCalloutFailure: "\u0421\u0431\u043E\u0439",
  blockMenuCalloutDanger: "\u041E\u043F\u0430\u0441\u043D\u043E\u0441\u0442\u044C",
  blockMenuCalloutBug: "\u041E\u0448\u0438\u0431\u043A\u0430",
  blockMenuCalloutExample: "\u041F\u0440\u0438\u043C\u0435\u0440",
  blockMenuCalloutQuote: "\u0426\u0438\u0442\u0430\u0442\u0430",
  blockMenuCustom: "\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0435",
  blockMenuCodeBlock: "\u0411\u043B\u043E\u043A \u043A\u043E\u0434\u0430",
  blockMenuMathBlock: "\u0411\u043B\u043E\u043A \u0444\u043E\u0440\u043C\u0443\u043B\u044B",
  blockMenuMermaid: "\u0414\u0438\u0430\u0433\u0440\u0430\u043C\u043C\u0430 Mermaid",
  blockMenuComment: "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439",
  blockMenuCopyLink: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u0431\u043B\u043E\u043A",
  blockMenuCopy: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0431\u043B\u043E\u043A",
  blockMenuCut: "\u0412\u044B\u0440\u0435\u0437\u0430\u0442\u044C \u0431\u043B\u043E\u043A",
  blockMenuDelete: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0431\u043B\u043E\u043A",
  blockMenuBack: "\u041D\u0430\u0437\u0430\u0434",
  blockMenuConversionFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0442\u0438\u043F \u0431\u043B\u043E\u043A\u0430.",
  blockMenuCopyLinkFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u0431\u043B\u043E\u043A.",
  blockMenuCopyLinkSuccess: "\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0430 \u0431\u043B\u043E\u043A \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430",
  blockMenuCopyFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0431\u043B\u043E\u043A.",
  blockMenuCutFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u0440\u0435\u0437\u0430\u0442\u044C \u0431\u043B\u043E\u043A.",
  blockMenuDeleteFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u0431\u043B\u043E\u043A.",
  headingAppearance: "\u0412\u043D\u0435\u0448\u043D\u0438\u0439 \u0432\u0438\u0434",
  headingBehavior: "\u041F\u043E\u0432\u0435\u0434\u0435\u043D\u0438\u0435",
  headingBlockMenu: "\u0412\u0441\u043F\u043B\u044B\u0432\u0430\u044E\u0449\u0435\u0435 \u043C\u0435\u043D\u044E",
  headingBlockConversions: "\u041F\u0440\u0435\u043E\u0431\u0440\u0430\u0437\u043E\u0432\u0430\u043D\u0438\u044F \u0442\u0438\u043F\u043E\u0432 \u0431\u043B\u043E\u043A\u043E\u0432",
  headingBlockActions: "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u0441 \u0431\u043B\u043E\u043A\u043E\u043C",
  actionCopyLinkDesc: '\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 \u043D\u0430 \u0431\u043B\u043E\u043A" \u0432\u043D\u0438\u0437\u0443 \u043C\u0435\u043D\u044E',
  actionCopyDesc: '\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0431\u043B\u043E\u043A" \u0432\u043D\u0438\u0437\u0443 \u043C\u0435\u043D\u044E',
  actionCutDesc: '\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C "\u0412\u044B\u0440\u0435\u0437\u0430\u0442\u044C \u0431\u043B\u043E\u043A" \u0432\u043D\u0438\u0437\u0443 \u043C\u0435\u043D\u044E',
  actionDeleteDesc: '\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0431\u043B\u043E\u043A" \u0432\u043D\u0438\u0437\u0443 \u043C\u0435\u043D\u044E',
  customBlockStylesAdd: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0441\u0442\u0438\u043B\u044C",
  customStyleLabel: "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435",
  customStyleLabelDesc: "\u041E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u043C\u043E\u0435 \u0438\u043C\u044F \u0432 \u043C\u0435\u043D\u044E \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  customStyleIcon: "\u0418\u043A\u043E\u043D\u043A\u0430",
  customStyleIconDesc: "\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \u043A\u043D\u043E\u043F\u043A\u0443 \u0438\u043A\u043E\u043D\u043A\u0438, \u0447\u0442\u043E\u0431\u044B \u0432\u044B\u0431\u0440\u0430\u0442\u044C, \u0438\u043B\u0438 \u0432\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440",
  customStyleChooseIcon: "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0438\u043A\u043E\u043D\u043A\u0443",
  customStyleTemplate: "\u0428\u0430\u0431\u043B\u043E\u043D",
  customStyleTemplateDesc: "\u0428\u0430\u0431\u043B\u043E\u043D Markdown \u0441 ${content} \u0438 \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u043C\u0438 ${var}",
  customStyleTemplateRequired: "\u0428\u0430\u0431\u043B\u043E\u043D \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C ${content}.",
  customStyleVariables: "\u041F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0435",
  customStyleVariableName: "\u0418\u043C\u044F",
  customStyleVariableValue: "\u0417\u043D\u0430\u0447\u0435\u043D\u0438\u0435",
  customStyleAddVariable: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u0443\u044E",
  customStyleRemoveVariable: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u0443\u044E",
  customStyleInvalidVariables: "\u0418\u043C\u0435\u043D\u0430 \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0445 \u0434\u043E\u043B\u0436\u043D\u044B \u0431\u044B\u0442\u044C \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u043C\u0438 \u0438 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0435 \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B, \u043F\u043E\u0434\u0447\u0451\u0440\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u0438\u043B\u0438 \u0434\u0435\u0444\u0438\u0441\u044B. \u0418\u043C\u044F content \u0437\u0430\u0440\u0435\u0437\u0435\u0440\u0432\u0438\u0440\u043E\u0432\u0430\u043D\u043E.",
  customStyleLinePrefix: "\u041F\u0440\u0435\u0444\u0438\u043A\u0441 \u0441\u0442\u0440\u043E\u043A",
  customStyleLinePrefixDesc: '\u041D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u0435\u0444\u0438\u043A\u0441 \u0434\u043B\u044F \u043A\u0430\u0436\u0434\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, "> " \u0434\u043B\u044F callout)',
  customStyleLinePrefixPlaceholder: "\u041D\u0435\u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E, \u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440 \xAB> \xBB \u0434\u043B\u044F \u0432\u044B\u043D\u043E\u0441\u043E\u043A",
  customStyleModalTitleNew: "\u041D\u043E\u0432\u044B\u0439 \u0441\u0442\u0438\u043B\u044C \u0431\u043B\u043E\u043A\u0430",
  customStyleModalTitleEdit: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0442\u0438\u043B\u044C \u0431\u043B\u043E\u043A\u0430",
  customStyleSave: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",
  customStyleCancel: "\u041E\u0442\u043C\u0435\u043D\u0430",
  handleColor: "\u0426\u0432\u0435\u0442 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  handleColorDesc: "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u0446\u0432\u0435\u0442 \u0430\u043A\u0446\u0435\u043D\u0442\u0430 \u0442\u0435\u043C\u044B \u0438\u043B\u0438 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0441\u0432\u043E\u0439",
  optionTheme: "\u0422\u0435\u043C\u0430",
  optionCustom: "\u0421\u0432\u043E\u0439",
  handleVisibility: "\u0412\u0438\u0434\u0438\u043C\u043E\u0441\u0442\u044C \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  handleVisibilityDesc: "\u0423\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u0435 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435\u043C \u043C\u0430\u0440\u043A\u0435\u0440\u043E\u0432 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F",
  optionHover: "\u041F\u0440\u0438 \u043D\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u0438",
  optionAlways: "\u0412\u0441\u0435\u0433\u0434\u0430",
  optionHidden: "\u0421\u043A\u0440\u044B\u0442",
  selectionVisualStyle: "\u0421\u0442\u0438\u043B\u044C \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u044F \u0431\u043B\u043E\u043A\u0430",
  selectionVisualStyleDesc: "\u041E\u0431\u0449\u0438\u0439 \u0441\u0442\u0438\u043B\u044C \u043F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0438 \u043F\u0440\u0438 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u0438",
  optionBlockSelectionVisualOutline: "\u0422\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u043D\u0442\u0443\u0440",
  optionBlockSelectionVisualSubtle: "\u041B\u0451\u0433\u043A\u0430\u044F \u043F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430",
  optionBlockSelectionVisualFilled: "\u0417\u0430\u043B\u0438\u0432\u043A\u0430",
  enableBlockSelectionHighlight: "\u041F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u0435\u043C\u043E\u0433\u043E \u0431\u043B\u043E\u043A\u0430",
  enableBlockSelectionHighlightDesc: "\u041F\u043E\u0434\u0441\u0432\u0435\u0447\u0438\u0432\u0430\u0442\u044C \u0431\u043B\u043E\u043A \u0432\u043E \u0432\u0440\u0435\u043C\u044F \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F",
  handleIcon: "\u0418\u043A\u043E\u043D\u043A\u0430 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  handleIconDesc: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0442\u0438\u043B\u044C \u0438\u043A\u043E\u043D\u043A\u0438 \u0434\u043B\u044F \u043C\u0430\u0440\u043A\u0435\u0440\u043E\u0432 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F",
  enableHandleCapsule: "\u041A\u0430\u043F\u0441\u0443\u043B\u044C\u043D\u044B\u0439 \u043C\u0430\u0440\u043A\u0435\u0440",
  enableHandleCapsuleDesc: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043A\u0430\u043F\u0441\u0443\u043B\u044C\u043D\u0443\u044E \u043F\u043E\u0434\u043B\u043E\u0436\u043A\u0443 \u0438 \u0437\u043D\u0430\u0447\u043E\u043A \u0442\u0438\u043F\u0430 \u0431\u043B\u043E\u043A\u0430 \u0432\u043E\u043A\u0440\u0443\u0433 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  customHandleIcon: "\u0421\u0432\u043E\u044F \u0438\u043A\u043E\u043D\u043A\u0430 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  customHandleIconSearch: "\u041F\u043E\u0438\u0441\u043A \u0438\u043A\u043E\u043D\u043E\u043A\u2026",
  iconDot: "\u25CF \u0442\u043E\u0447\u043A\u0430",
  iconGripDots: "\u283F \u0442\u043E\u0447\u043A\u0438 \u0437\u0430\u0445\u0432\u0430\u0442\u0430",
  iconGripLines: "\u2630 \u043B\u0438\u043D\u0438\u0438 \u0437\u0430\u0445\u0432\u0430\u0442\u0430",
  iconSquare: "\u25A0 \u043A\u0432\u0430\u0434\u0440\u0430\u0442",
  handleSize: "\u0420\u0430\u0437\u043C\u0435\u0440 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  handleSizeDesc: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0440\u0430\u0437\u043C\u0435\u0440\u0430 \u043C\u0430\u0440\u043A\u0435\u0440\u043E\u0432 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F (px)",
  handleOffset: "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u043E\u0435 \u0441\u043C\u0435\u0449\u0435\u043D\u0438\u0435 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  handleOffsetDesc: "\u041E\u0442\u0440\u0438\u0446\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0435 = \u0432\u043B\u0435\u0432\u043E, \u043F\u043E\u043B\u043E\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0435 = \u0432\u043F\u0440\u0430\u0432\u043E",
  handleGutterPosition: "\u0421\u0442\u043E\u0440\u043E\u043D\u0430 \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  handleGutterPositionDesc: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043C\u0430\u0440\u043A\u0435\u0440 \u0441\u043B\u0435\u0432\u0430 \u0438\u043B\u0438 \u0441\u043F\u0440\u0430\u0432\u0430 \u043E\u0442 \u0440\u0435\u0434\u0430\u043A\u0442\u043E\u0440\u0430",
  optionLeft: "\u0421\u043B\u0435\u0432\u0430",
  optionRight: "\u0421\u043F\u0440\u0430\u0432\u0430",
  indicatorColor: "\u0426\u0432\u0435\u0442 \u0438\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440\u0430",
  indicatorColorDesc: "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u0446\u0432\u0435\u0442 \u0430\u043A\u0446\u0435\u043D\u0442\u0430 \u0442\u0435\u043C\u044B \u0438\u043B\u0438 \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u0441\u0432\u043E\u0439",
  multiLineSelection: "\u0412\u044B\u0431\u043E\u0440 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u0445 \u0431\u043B\u043E\u043A\u043E\u0432",
  multiLineSelectionDesc: "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0434\u0438\u043D \u0431\u043B\u043E\u043A \u0437\u0430 \u0440\u0430\u0437",
  mobileDragLongPressMs: "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0433\u043E\u0442\u043E\u0432\u043D\u043E\u0441\u0442\u0438 \u043A \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044E (\u043C\u043E\u0431.)",
  mobileDragLongPressMsDesc: "\u041D\u0430 \u043C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u043C (\u0440\u0435\u0436\u0438\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u0432\u043A\u043B\u044E\u0447\u0451\u043D) \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0443\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0442\u044C \u043F\u0435\u0440\u0435\u0434 \u043D\u0430\u0447\u0430\u043B\u043E\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F (\u043C\u0441)",
  mouseRangeSelectLongPressMs: "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0434\u043E\u043B\u0433\u043E\u0433\u043E \u043D\u0430\u0436\u0430\u0442\u0438\u044F \u0434\u043B\u044F \u043C\u0443\u043B\u044C\u0442\u0438\u0432\u044B\u0431\u043E\u0440\u0430",
  mouseRangeSelectLongPressMsDesc: "\u0421\u043A\u043E\u043B\u044C\u043A\u043E \u0443\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0442\u044C \u043C\u0430\u0440\u043A\u0435\u0440 (\u0438\u043B\u0438 \u0441\u0442\u0440\u043E\u043A\u0443 \u0432 \u043C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u043C \u0440\u0435\u0436\u0438\u043C\u0435) \u043F\u0435\u0440\u0435\u0434 \u0432\u0445\u043E\u0434\u043E\u043C \u0432 \u0432\u044B\u0431\u043E\u0440 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u0438\u0445 \u0431\u043B\u043E\u043A\u043E\u0432 (\u043C\u0441)",
  autoScrollEdgeZonePx: "\u0417\u043E\u043D\u0430 \u0430\u0432\u0442\u043E\u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438",
  autoScrollEdgeZonePxDesc: "\u0420\u0430\u0441\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u043E\u0442 \u043A\u0440\u0430\u044F \u043E\u043A\u043D\u0430 \u0434\u043B\u044F \u0437\u0430\u043F\u0443\u0441\u043A\u0430 \u0430\u0432\u0442\u043E\u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438 \u043F\u0440\u0438 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u0438 (\u043F\u0438\u043A\u0441)",
  autoScrollMaxSpeedPx: "\u041C\u0430\u043A\u0441. \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0430\u0432\u0442\u043E\u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438",
  autoScrollMaxSpeedPxDesc: "\u041C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u043E\u0435 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u043F\u0438\u043A\u0441\u0435\u043B\u0435\u0439 \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438 \u0437\u0430 \u043A\u0430\u0434\u0440",
  disableMobileDragModeAfterDrop: "\u041E\u0442\u043A\u043B\u044E\u0447\u0430\u0442\u044C \u0440\u0435\u0436\u0438\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u043F\u043E\u0441\u043B\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u044F",
  disableMobileDragModeAfterDropDesc: "\u041D\u0430 \u043C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u043C \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0432\u044B\u0445\u043E\u0434\u0438\u0442\u044C \u0438\u0437 \u0440\u0435\u0436\u0438\u043C\u0430 \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u043F\u043E\u0441\u043B\u0435 \u0443\u0441\u043F\u0435\u0448\u043D\u043E\u0433\u043E \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u0438\u044F \u0431\u043B\u043E\u043A\u0430",
  mobileTextLongPressDrag: "\u041F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u0435 \u0434\u043E\u043B\u0433\u0438\u043C \u043D\u0430\u0436\u0430\u0442\u0438\u0435\u043C \u043D\u0430 \u043C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u043C",
  mobileTextLongPressDragDesc: "\u041D\u0430 \u043C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u043C \u0443\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0439\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0443 \u0442\u0435\u043A\u0441\u0442\u0430 \u0438\u043B\u0438 \u0431\u043B\u043E\u043A, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u044C \u0435\u0433\u043E \u043D\u0430\u043F\u0440\u044F\u043C\u0443\u044E \u0431\u0435\u0437 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0438\u044F \u043C\u0430\u0440\u043A\u0435\u0440\u0430",
  optionMobileDragModeToggleViewAction: "\u041F\u0430\u043D\u0435\u043B\u044C \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0439",
  // Dragger Enhanced
  listMoveUp: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u0432\u0435\u0440\u0445",
  listMoveDown: "\u041F\u0435\u0440\u0435\u043C\u0435\u0441\u0442\u0438\u0442\u044C \u0432\u043D\u0438\u0437",
  listMoveTop: "\u0412 \u043D\u0430\u0447\u0430\u043B\u043E \u0433\u0440\u0443\u043F\u043F\u044B",
  listMoveBottom: "\u0412 \u043A\u043E\u043D\u0435\u0446 \u0433\u0440\u0443\u043F\u043F\u044B",
  listSortAsc: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u0430\u043D\u0438\u044E",
  listSortDesc: "\u0421\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u043E \u0443\u0431\u044B\u0432\u0430\u043D\u0438\u044E",
  listReverse: "\u041E\u0431\u0440\u0430\u0442\u043D\u044B\u0439 \u043F\u043E\u0440\u044F\u0434\u043E\u043A",
  listReorderUnchanged: "\u0421\u043F\u0438\u0441\u043E\u043A \u0443\u0436\u0435 \u0443\u043F\u043E\u0440\u044F\u0434\u043E\u0447\u0435\u043D.",
  listReorderFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0438\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u043F\u043E\u0440\u044F\u0434\u043E\u043A. \u0412\u043E\u0437\u043C\u043E\u0436\u043D\u043E, \u0437\u0430\u043C\u0435\u0442\u043A\u0430 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u0430\u0441\u044C \u043F\u043E\u0441\u043B\u0435 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F \u043C\u0435\u043D\u044E.",
  commandChangeBlockType: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0442\u0438\u043F \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u0431\u043B\u043E\u043A\u0430",
  commandToggleMobileDragMode: "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0440\u0435\u0436\u0438\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F",
  mobileDragModeOn: "\u0420\u0435\u0436\u0438\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u0432\u043A\u043B\u044E\u0447\u0451\u043D",
  mobileDragModeOff: "\u0420\u0435\u0436\u0438\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D",
  displayLanguage: "\u042F\u0437\u044B\u043A / Language",
  displayLanguageDesc: "\u042F\u0437\u044B\u043A \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043A, \u043C\u0435\u043D\u044E \u0438 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0439",
  optionLanguageAuto: "\u041A\u0430\u043A \u0432 Obsidian",
  autoAdjustHandlePosition: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u043F\u043E\u0437\u0438\u0446\u0438\u044F",
  autoAdjustHandlePositionDesc: "\u0415\u0441\u043B\u0438 \u043F\u043E\u043B\u044F \u0441\u043B\u0438\u0448\u043A\u043E\u043C \u0443\u0437\u043A\u0438\u0435, \u043D\u0435\u043C\u043D\u043E\u0433\u043E \u0441\u0434\u0432\u0438\u0433\u0430\u0435\u0442 \u0442\u0435\u043A\u0441\u0442, \u0447\u0442\u043E\u0431\u044B \u043C\u0430\u0440\u043A\u0435\u0440\u044B \u043D\u0435 \u043E\u0431\u0440\u0435\u0437\u0430\u043B\u0438\u0441\u044C \u0438 \u043D\u0435 \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u043B\u0438 \u043D\u043E\u043C\u0435\u0440\u0430 \u0441\u0442\u0440\u043E\u043A",
  handleOpacity: "\u041D\u0435\u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u044C",
  handleOpacityDesc: "0% \u2014 \u043D\u0435\u0432\u0438\u0434\u0438\u043C\u044B\u0439, 100% \u2014 \u043F\u043E\u043B\u043D\u043E\u0441\u0442\u044C\u044E \u043D\u0435\u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u044B\u0439",
  handleHoverOpacity: "\u041D\u0435\u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u044C \u043F\u0440\u0438 \u043D\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u0438",
  handleHoverOpacityDesc: "\u041A\u043E\u0433\u0434\u0430 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u044C \u043D\u0430\u0434 \u043C\u0430\u0440\u043A\u0435\u0440\u043E\u043C (0\u2013100%)",
  showBlockTypeIcon: "\u0417\u043D\u0430\u0447\u043E\u043A \u0442\u0438\u043F\u0430 \u0431\u043B\u043E\u043A\u0430",
  showBlockTypeIconDesc: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043D\u0430 \u043C\u0430\u0440\u043A\u0435\u0440\u0435 \u0437\u043D\u0430\u0447\u043E\u043A \u0442\u0438\u043F\u0430 \u0431\u043B\u043E\u043A\u0430",
  headingHandleTargets: "\u0411\u043B\u043E\u043A\u0438 \u0441 \u043C\u0430\u0440\u043A\u0435\u0440\u0430\u043C\u0438",
  listOnlyMode: "\u0422\u043E\u043B\u044C\u043A\u043E \u0441\u043F\u0438\u0441\u043A\u0438",
  listOnlyModeDesc: "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043C\u0430\u0440\u043A\u0435\u0440\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0441\u043F\u0438\u0441\u043A\u043E\u0432. \u041F\u043E\u043A\u0430 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u043E, \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0430\u0442\u0435\u043B\u0438 \u043D\u0438\u0436\u0435 \u043D\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0442",
  kindParagraph: "\u0410\u0431\u0437\u0430\u0446\u044B",
  kindHeading: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0438",
  kindBullet: "\u041C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0441\u043F\u0438\u0441\u043A\u0438",
  kindOrdered: "\u041D\u0443\u043C\u0435\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0441\u043F\u0438\u0441\u043A\u0438",
  kindTask: "\u0421\u043F\u0438\u0441\u043A\u0438 \u0437\u0430\u0434\u0430\u0447",
  kindQuote: "\u0426\u0438\u0442\u0430\u0442\u044B",
  kindCode: "\u0411\u043B\u043E\u043A\u0438 \u043A\u043E\u0434\u0430",
  kindTable: "\u0422\u0430\u0431\u043B\u0438\u0446\u044B",
  kindCallout: "\u0412\u044B\u043D\u043E\u0441\u043A\u0438",
  kindOther: "\u0414\u0440\u0443\u0433\u043E\u0435 (\u0444\u043E\u0440\u043C\u0443\u043B\u044B, \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438, \u043B\u0438\u043D\u0438\u0438)"
};

// src/plugin/i18n/ja.ts
var ja = {
  partialNoteDrop: "\u30D6\u30ED\u30C3\u30AF\u306F\u79FB\u52D5\u5148\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3057\u305F\u3002\u79FB\u52D5\u4E2D\u306B\u5143\u306E\u30CE\u30FC\u30C8\u304C\u5909\u66F4\u3055\u308C\u305F\u305F\u3081\u3001\u5143\u306E\u30D6\u30ED\u30C3\u30AF\u306F\u524A\u9664\u305B\u305A\u306B\u6B8B\u3057\u3066\u3044\u307E\u3059\u3002",
  // Block menu
  blockMenuParagraph: "\u6BB5\u843D",
  blockMenuHeading: "\u898B\u51FA\u3057",
  blockMenuList: "\u30EA\u30B9\u30C8",
  blockMenuBulletList: "\u7B87\u6761\u66F8\u304D",
  blockMenuNumberedList: "\u756A\u53F7\u4ED8\u304D\u30EA\u30B9\u30C8",
  blockMenuTaskList: "\u30C1\u30A7\u30C3\u30AF\u30DC\u30C3\u30AF\u30B9",
  blockMenuQuote: "\u5F15\u7528",
  blockMenuCallout: "\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8",
  blockMenuCalloutNote: "\u30CE\u30FC\u30C8",
  blockMenuCalloutAbstract: "\u8981\u7D04",
  blockMenuCalloutInfo: "\u60C5\u5831",
  blockMenuCalloutTodo: "ToDo",
  blockMenuCalloutTip: "\u30D2\u30F3\u30C8",
  blockMenuCalloutSuccess: "\u6210\u529F",
  blockMenuCalloutQuestion: "\u8CEA\u554F",
  blockMenuCalloutWarning: "\u8B66\u544A",
  blockMenuCalloutFailure: "\u5931\u6557",
  blockMenuCalloutDanger: "\u5371\u967A",
  blockMenuCalloutBug: "\u30D0\u30B0",
  blockMenuCalloutExample: "\u4F8B",
  blockMenuCalloutQuote: "\u5F15\u7528",
  blockMenuCustom: "\u30AB\u30B9\u30BF\u30E0",
  blockMenuCodeBlock: "\u30B3\u30FC\u30C9\u30D6\u30ED\u30C3\u30AF",
  blockMenuMathBlock: "\u6570\u5F0F\u30D6\u30ED\u30C3\u30AF",
  blockMenuMermaid: "Mermaid\u56F3",
  blockMenuComment: "\u30B3\u30E1\u30F3\u30C8",
  blockMenuCopyLink: "\u30D6\u30ED\u30C3\u30AF\u3078\u306E\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC",
  blockMenuCopy: "\u30D6\u30ED\u30C3\u30AF\u3092\u30B3\u30D4\u30FC",
  blockMenuCut: "\u30D6\u30ED\u30C3\u30AF\u3092\u5207\u308A\u53D6\u308A",
  blockMenuDelete: "\u30D6\u30ED\u30C3\u30AF\u3092\u524A\u9664",
  blockMenuBack: "\u623B\u308B",
  blockMenuConversionFailed: "\u30D6\u30ED\u30C3\u30AF\u306E\u7A2E\u985E\u3092\u5909\u66F4\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  blockMenuCopyLinkFailed: "\u30D6\u30ED\u30C3\u30AF\u3078\u306E\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  blockMenuCopyLinkSuccess: "\u30D6\u30ED\u30C3\u30AF\u3078\u306E\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F",
  blockMenuCopyFailed: "\u30D6\u30ED\u30C3\u30AF\u3092\u30B3\u30D4\u30FC\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  blockMenuCutFailed: "\u30D6\u30ED\u30C3\u30AF\u3092\u5207\u308A\u53D6\u308C\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  blockMenuDeleteFailed: "\u30D6\u30ED\u30C3\u30AF\u3092\u524A\u9664\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  headingAppearance: "\u5916\u89B3",
  headingBehavior: "\u52D5\u4F5C",
  headingBlockMenu: "\u30CF\u30F3\u30C9\u30EB\u306E\u30E1\u30CB\u30E5\u30FC",
  headingBlockConversions: "\u30D6\u30ED\u30C3\u30AF\u306E\u7A2E\u985E\u306E\u5909\u66F4",
  headingBlockActions: "\u30D6\u30ED\u30C3\u30AF\u306E\u64CD\u4F5C",
  actionCopyLinkDesc: "\u30E1\u30CB\u30E5\u30FC\u306E\u4E0B\u90E8\u306B\u300C\u30D6\u30ED\u30C3\u30AF\u3078\u306E\u30EA\u30F3\u30AF\u3092\u30B3\u30D4\u30FC\u300D\u3092\u8868\u793A\u3057\u307E\u3059",
  actionCopyDesc: "\u30E1\u30CB\u30E5\u30FC\u306E\u4E0B\u90E8\u306B\u300C\u30D6\u30ED\u30C3\u30AF\u3092\u30B3\u30D4\u30FC\u300D\u3092\u8868\u793A\u3057\u307E\u3059",
  actionCutDesc: "\u30E1\u30CB\u30E5\u30FC\u306E\u4E0B\u90E8\u306B\u300C\u30D6\u30ED\u30C3\u30AF\u3092\u5207\u308A\u53D6\u308A\u300D\u3092\u8868\u793A\u3057\u307E\u3059",
  actionDeleteDesc: "\u30E1\u30CB\u30E5\u30FC\u306E\u4E0B\u90E8\u306B\u300C\u30D6\u30ED\u30C3\u30AF\u3092\u524A\u9664\u300D\u3092\u8868\u793A\u3057\u307E\u3059",
  customBlockStylesAdd: "\u30AB\u30B9\u30BF\u30E0\u30B9\u30BF\u30A4\u30EB\u3092\u8FFD\u52A0",
  customStyleLabel: "\u540D\u524D",
  customStyleLabelDesc: "\u30CF\u30F3\u30C9\u30EB\u306E\u30E1\u30CB\u30E5\u30FC\u306B\u8868\u793A\u3059\u308B\u540D\u524D",
  customStyleIcon: "\u30A2\u30A4\u30B3\u30F3",
  customStyleIconDesc: "\u30DC\u30BF\u30F3\u304B\u3089\u9078\u3076\u304B\u3001\u30A2\u30A4\u30B3\u30F3ID\u3092\u76F4\u63A5\u5165\u529B\u3057\u307E\u3059",
  customStyleChooseIcon: "\u30A2\u30A4\u30B3\u30F3\u3092\u9078\u629E",
  customStyleTemplate: "\u30C6\u30F3\u30D7\u30EC\u30FC\u30C8",
  customStyleTemplateDesc: "${content}\u3092\u542B\u3080Markdown\u30C6\u30F3\u30D7\u30EC\u30FC\u30C8\u3002\u5FC5\u8981\u306B\u5FDC\u3058\u3066${\u5909\u6570\u540D}\u3082\u4F7F\u3048\u307E\u3059",
  customStyleTemplateRequired: "\u30C6\u30F3\u30D7\u30EC\u30FC\u30C8\u306B\u306F${content}\u304C\u5FC5\u8981\u3067\u3059\u3002",
  customStyleVariables: "\u5909\u6570",
  customStyleVariableName: "\u5909\u6570\u540D",
  customStyleVariableValue: "\u5024",
  customStyleAddVariable: "\u5909\u6570\u3092\u8FFD\u52A0",
  customStyleRemoveVariable: "\u5909\u6570\u3092\u524A\u9664",
  customStyleInvalidVariables: "\u5909\u6570\u540D\u306B\u306F\u534A\u89D2\u82F1\u6570\u5B57\u30FB\u30A2\u30F3\u30C0\u30FC\u30B9\u30B3\u30A2\u30FB\u30CF\u30A4\u30D5\u30F3\u3092\u4F7F\u3044\u3001\u91CD\u8907\u3057\u306A\u3044\u3088\u3046\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u300Ccontent\u300D\u306F\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093\u3002",
  customStyleLinePrefix: "\u884C\u982D\u306B\u4ED8\u3051\u308B\u6587\u5B57",
  customStyleLinePrefixDesc: "\u672C\u6587\u306E\u5404\u884C\u306E\u5148\u982D\u306B\u4ED8\u3051\u308B\u6587\u5B57\uFF08\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8\u306A\u3089\u300C> \u300D\uFF09",
  customStyleLinePrefixPlaceholder: "\u7701\u7565\u53EF\uFF08\u4F8B\uFF1A\u300C> \u300D\uFF09",
  customStyleModalTitleNew: "\u30AB\u30B9\u30BF\u30E0\u30B9\u30BF\u30A4\u30EB\u3092\u8FFD\u52A0",
  customStyleModalTitleEdit: "\u30AB\u30B9\u30BF\u30E0\u30B9\u30BF\u30A4\u30EB\u3092\u7DE8\u96C6",
  customStyleSave: "\u4FDD\u5B58",
  customStyleCancel: "\u30AD\u30E3\u30F3\u30BB\u30EB",
  handleColor: "\u30CF\u30F3\u30C9\u30EB\u306E\u8272",
  handleColorDesc: "\u30C6\u30FC\u30DE\u306E\u30A2\u30AF\u30BB\u30F3\u30C8\u30AB\u30E9\u30FC\u306B\u5408\u308F\u305B\u308B\u304B\u3001\u597D\u304D\u306A\u8272\u3092\u6307\u5B9A\u3057\u307E\u3059",
  optionTheme: "\u30C6\u30FC\u30DE\u306B\u5408\u308F\u305B\u308B",
  optionCustom: "\u30AB\u30B9\u30BF\u30E0",
  handleVisibility: "\u8868\u793A\u65B9\u6CD5",
  handleVisibilityDesc: "\u30C9\u30E9\u30C3\u30B0\u30CF\u30F3\u30C9\u30EB\u3092\u3044\u3064\u8868\u793A\u3059\u308B\u304B\u3092\u9078\u3073\u307E\u3059",
  optionHover: "\u30DE\u30A6\u30B9\u3092\u91CD\u306D\u305F\u3068\u304D",
  optionAlways: "\u5E38\u306B\u8868\u793A",
  optionHidden: "\u975E\u8868\u793A",
  selectionVisualStyle: "\u9078\u629E\u4E2D\u306E\u30D6\u30ED\u30C3\u30AF\u306E\u898B\u305F\u76EE",
  selectionVisualStyleDesc: "\u30C9\u30E9\u30C3\u30B0\u4E2D\u30FB\u8907\u6570\u9078\u629E\u4E2D\u306E\u30D6\u30ED\u30C3\u30AF\u3092\u5F37\u8ABF\u3059\u308B\u30B9\u30BF\u30A4\u30EB\u3067\u3059",
  optionBlockSelectionVisualOutline: "\u67A0\u7DDA\u306E\u307F",
  optionBlockSelectionVisualSubtle: "\u63A7\u3048\u3081\u306B\u5F37\u8ABF",
  optionBlockSelectionVisualFilled: "\u80CC\u666F\u3092\u5857\u308A\u3064\u3076\u3059",
  enableBlockSelectionHighlight: "\u9078\u629E\u4E2D\u306E\u30D6\u30ED\u30C3\u30AF\u3092\u5F37\u8ABF\u8868\u793A",
  enableBlockSelectionHighlightDesc: "\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u3044\u308B\u30D6\u30ED\u30C3\u30AF\u3092\u5F37\u8ABF\u8868\u793A\u3057\u307E\u3059",
  handleIcon: "\u30CF\u30F3\u30C9\u30EB\u306E\u5F62",
  handleIconDesc: "\u30C9\u30E9\u30C3\u30B0\u30CF\u30F3\u30C9\u30EB\u306E\u30A2\u30A4\u30B3\u30F3\u3092\u9078\u3073\u307E\u3059",
  enableHandleCapsule: "\u30CF\u30F3\u30C9\u30EB\u3092\u67A0\u3067\u56F2\u3080",
  enableHandleCapsuleDesc: "\u30CF\u30F3\u30C9\u30EB\u306E\u67A0\u3068\u80CC\u666F\u3092\u8868\u793A\u3057\u307E\u3059\u3002\u30AA\u30D5\u306B\u3059\u308B\u3068\u30D6\u30ED\u30C3\u30AF\u7A2E\u5225\u30A2\u30A4\u30B3\u30F3\u3082\u975E\u8868\u793A\u306B\u306A\u308A\u307E\u3059",
  customHandleIcon: "\u30AB\u30B9\u30BF\u30E0\u30A2\u30A4\u30B3\u30F3",
  customHandleIconSearch: "\u30A2\u30A4\u30B3\u30F3\u3092\u691C\u7D22\u2026",
  iconDot: "\u25CF \u4E38",
  iconGripDots: "\u283F 6\u70B9\u30B0\u30EA\u30C3\u30D7",
  iconGripLines: "\u2630 3\u672C\u7DDA",
  iconSquare: "\u25A0 \u56DB\u89D2",
  handleSize: "\u30CF\u30F3\u30C9\u30EB\u306E\u30B5\u30A4\u30BA",
  handleSizeDesc: "\u30C9\u30E9\u30C3\u30B0\u30CF\u30F3\u30C9\u30EB\u306E\u5927\u304D\u3055\uFF08px\uFF09",
  handleOffset: "\u6A2A\u65B9\u5411\u306E\u4F4D\u7F6E",
  handleOffsetDesc: "\u30CF\u30F3\u30C9\u30EB\u306E\u4F4D\u7F6E\u3092\u5FAE\u8ABF\u6574\u3057\u307E\u3059\uFF08px\uFF09\u3002\u30DE\u30A4\u30CA\u30B9\u3067\u5DE6\u3001\u30D7\u30E9\u30B9\u3067\u53F3\u306B\u52D5\u304D\u307E\u3059",
  handleGutterPosition: "\u30CF\u30F3\u30C9\u30EB\u3092\u8868\u793A\u3059\u308B\u5074",
  handleGutterPositionDesc: "\u30A8\u30C7\u30A3\u30BF\u306E\u5DE6\u5074\u30FB\u53F3\u5074\u306E\u3069\u3061\u3089\u306B\u30CF\u30F3\u30C9\u30EB\u3092\u8868\u793A\u3059\u308B\u304B\u3092\u9078\u3073\u307E\u3059",
  optionLeft: "\u5DE6\u5074",
  optionRight: "\u53F3\u5074",
  indicatorColor: "\u79FB\u52D5\u5148\u306E\u7DDA\u306E\u8272",
  indicatorColorDesc: "\u30C6\u30FC\u30DE\u306E\u30A2\u30AF\u30BB\u30F3\u30C8\u30AB\u30E9\u30FC\u306B\u5408\u308F\u305B\u308B\u304B\u3001\u597D\u304D\u306A\u8272\u3092\u6307\u5B9A\u3057\u307E\u3059",
  multiLineSelection: "\u8907\u6570\u30D6\u30ED\u30C3\u30AF\u306E\u9078\u629E",
  multiLineSelectionDesc: "\u30AA\u30D5\u306B\u3059\u308B\u3068\u3001\u30D6\u30ED\u30C3\u30AF\u30921\u3064\u305A\u3064\u3060\u3051\u30C9\u30E9\u30C3\u30B0\u3067\u304D\u307E\u3059",
  mobileDragLongPressMs: "\u30C9\u30E9\u30C3\u30B0\u958B\u59CB\u307E\u3067\u306E\u9577\u62BC\u3057\u6642\u9593\uFF08\u30E2\u30D0\u30A4\u30EB\uFF09",
  mobileDragLongPressMsDesc: "\u30E2\u30D0\u30A4\u30EB\u306E\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\u4E2D\u3001\u3053\u306E\u6642\u9593\u3060\u3051\u62BC\u3057\u7D9A\u3051\u308B\u3068\u30C9\u30E9\u30C3\u30B0\u3067\u304D\u307E\u3059\uFF08\u30DF\u30EA\u79D2\uFF09",
  mouseRangeSelectLongPressMs: "\u8907\u6570\u9078\u629E\u307E\u3067\u306E\u9577\u62BC\u3057\u6642\u9593",
  mouseRangeSelectLongPressMsDesc: "\u30CF\u30F3\u30C9\u30EB\uFF08\u30E2\u30D0\u30A4\u30EB\u306E\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\u3067\u306F\u884C\uFF09\u3092\u3053\u306E\u6642\u9593\u3060\u3051\u62BC\u3057\u7D9A\u3051\u308B\u3068\u3001\u8907\u6570\u9078\u629E\u3092\u958B\u59CB\u3057\u307E\u3059\uFF08\u30DF\u30EA\u79D2\uFF09",
  autoScrollEdgeZonePx: "\u81EA\u52D5\u30B9\u30AF\u30ED\u30FC\u30EB\u3092\u59CB\u3081\u308B\u8DDD\u96E2",
  autoScrollEdgeZonePxDesc: "\u30C9\u30E9\u30C3\u30B0\u4E2D\u3001\u753B\u9762\u306E\u7AEF\u306B\u3053\u306E\u8DDD\u96E2\u307E\u3067\u8FD1\u3065\u304F\u3068\u81EA\u52D5\u3067\u30B9\u30AF\u30ED\u30FC\u30EB\u3057\u307E\u3059\uFF08px\uFF09",
  autoScrollMaxSpeedPx: "\u81EA\u52D5\u30B9\u30AF\u30ED\u30FC\u30EB\u306E\u6700\u5927\u901F\u5EA6",
  autoScrollMaxSpeedPxDesc: "1\u30D5\u30EC\u30FC\u30E0\u3042\u305F\u308A\u306E\u6700\u5927\u30B9\u30AF\u30ED\u30FC\u30EB\u91CF\uFF08px\uFF09",
  disableMobileDragModeAfterDrop: "\u79FB\u52D5\u5F8C\u306B\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\u3092\u7D42\u4E86",
  disableMobileDragModeAfterDropDesc: "\u30E2\u30D0\u30A4\u30EB\u3067\u30D6\u30ED\u30C3\u30AF\u3092\u79FB\u52D5\u3057\u305F\u3042\u3068\u3001\u81EA\u52D5\u3067\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\u3092\u7D42\u4E86\u3057\u307E\u3059",
  mobileTextLongPressDrag: "\u672C\u6587\u306E\u9577\u62BC\u3057\u3067\u30C9\u30E9\u30C3\u30B0\uFF08\u30E2\u30D0\u30A4\u30EB\uFF09",
  mobileTextLongPressDragDesc: "\u30E2\u30D0\u30A4\u30EB\u3067\u3001\u672C\u6587\u3084\u8868\u793A\u4E2D\u306E\u30D6\u30ED\u30C3\u30AF\u3092\u9577\u62BC\u3057\u3059\u308B\u3068\u3001\u30CF\u30F3\u30C9\u30EB\u3092\u4F7F\u308F\u305A\u306B\u305D\u306E\u307E\u307E\u30C9\u30E9\u30C3\u30B0\u3067\u304D\u307E\u3059",
  optionMobileDragModeToggleViewAction: "\u30CE\u30FC\u30C8\u4E0A\u90E8\u306B\u5207\u308A\u66FF\u3048\u30DC\u30BF\u30F3\u3092\u8868\u793A",
  // Dragger Enhanced
  listMoveUp: "\u4E0A\u306B\u79FB\u52D5",
  listMoveDown: "\u4E0B\u306B\u79FB\u52D5",
  listMoveTop: "\u30B0\u30EB\u30FC\u30D7\u306E\u5148\u982D\u306B\u79FB\u52D5",
  listMoveBottom: "\u30B0\u30EB\u30FC\u30D7\u306E\u672B\u5C3E\u306B\u79FB\u52D5",
  listSortAsc: "\u6607\u9806\u306B\u4E26\u3079\u66FF\u3048",
  listSortDesc: "\u964D\u9806\u306B\u4E26\u3079\u66FF\u3048",
  listReverse: "\u9006\u9806\u306B\u4E26\u3079\u66FF\u3048",
  listReorderUnchanged: "\u3059\u3067\u306B\u3053\u306E\u9806\u756A\u306B\u4E26\u3093\u3067\u3044\u307E\u3059\u3002",
  listReorderFailed: "\u30EA\u30B9\u30C8\u3092\u4E26\u3079\u66FF\u3048\u3089\u308C\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u30E1\u30CB\u30E5\u30FC\u3092\u958B\u3044\u305F\u3042\u3068\u306B\u30CE\u30FC\u30C8\u304C\u5909\u66F4\u3055\u308C\u305F\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002",
  commandChangeBlockType: "\u73FE\u5728\u306E\u30D6\u30ED\u30C3\u30AF\u306E\u7A2E\u985E\u3092\u5909\u66F4",
  commandToggleMobileDragMode: "\u30E2\u30D0\u30A4\u30EB\u306E\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\u3092\u5207\u308A\u66FF\u3048",
  mobileDragModeOn: "\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\uFF1A\u30AA\u30F3",
  mobileDragModeOff: "\u30C9\u30E9\u30C3\u30B0\u30E2\u30FC\u30C9\uFF1A\u30AA\u30D5",
  displayLanguage: "\u8868\u793A\u8A00\u8A9E / Language",
  displayLanguageDesc: "\u8A2D\u5B9A\u753B\u9762\u30FB\u30E1\u30CB\u30E5\u30FC\u30FB\u901A\u77E5\u306B\u4F7F\u3046\u8A00\u8A9E\u3067\u3059",
  optionLanguageAuto: "Obsidian\u306E\u8A00\u8A9E\u8A2D\u5B9A\u306B\u5408\u308F\u305B\u308B",
  autoAdjustHandlePosition: "\u8868\u793A\u4F4D\u7F6E\u3092\u81EA\u52D5\u8ABF\u6574",
  autoAdjustHandlePositionDesc: "\u4F59\u767D\u304C\u8DB3\u308A\u306A\u3044\u3068\u304D\u306F\u672C\u6587\u3092\u5C11\u3057\u5185\u5074\u306B\u5BC4\u305B\u3001\u30CF\u30F3\u30C9\u30EB\u304C\u96A0\u308C\u305F\u308A\u884C\u756A\u53F7\u306B\u91CD\u306A\u3063\u305F\u308A\u3057\u306A\u3044\u3088\u3046\u306B\u3057\u307E\u3059",
  handleOpacity: "\u901A\u5E38\u6642\u306E\u4E0D\u900F\u660E\u5EA6",
  handleOpacityDesc: "0%\u3067\u898B\u3048\u306A\u304F\u306A\u308A\u3001100%\u3067\u306F\u3063\u304D\u308A\u8868\u793A\u3055\u308C\u307E\u3059",
  handleHoverOpacity: "\u30DE\u30A6\u30B9\u3092\u91CD\u306D\u305F\u3068\u304D\u306E\u4E0D\u900F\u660E\u5EA6",
  handleHoverOpacityDesc: "\u30CF\u30F3\u30C9\u30EB\u306B\u30DE\u30A6\u30B9\u3092\u91CD\u306D\u305F\u3068\u304D\u306E\u6FC3\u3055\u3067\u3059\uFF080\uFF5E100%\uFF09",
  showBlockTypeIcon: "\u30D6\u30ED\u30C3\u30AF\u7A2E\u5225\u30A2\u30A4\u30B3\u30F3",
  showBlockTypeIconDesc: "\u898B\u51FA\u3057\u3084\u7B87\u6761\u66F8\u304D\u306A\u3069\u3001\u30D6\u30ED\u30C3\u30AF\u306E\u7A2E\u985E\u3092\u793A\u3059\u30A2\u30A4\u30B3\u30F3\u3092\u30CF\u30F3\u30C9\u30EB\u306B\u8868\u793A\u3057\u307E\u3059",
  headingHandleTargets: "\u30CF\u30F3\u30C9\u30EB\u3092\u8868\u793A\u3059\u308B\u30D6\u30ED\u30C3\u30AF",
  listOnlyMode: "\u7B87\u6761\u66F8\u304D\u5C02\u7528\u30E2\u30FC\u30C9",
  listOnlyModeDesc: "\u7B87\u6761\u66F8\u304D\u30FB\u756A\u53F7\u4ED8\u304D\u30EA\u30B9\u30C8\u30FB\u30C1\u30A7\u30C3\u30AF\u30DC\u30C3\u30AF\u30B9\u3060\u3051\u306B\u30CF\u30F3\u30C9\u30EB\u3092\u8868\u793A\u3057\u307E\u3059\u3002\u30AA\u30F3\u306E\u9593\u3001\u4E0B\u306E\u500B\u5225\u8A2D\u5B9A\u306F\u4F7F\u308F\u308C\u307E\u305B\u3093",
  kindParagraph: "\u901A\u5E38\u306E\u6BB5\u843D",
  kindHeading: "\u898B\u51FA\u3057",
  kindBullet: "\u7B87\u6761\u66F8\u304D",
  kindOrdered: "\u756A\u53F7\u4ED8\u304D\u30EA\u30B9\u30C8",
  kindTask: "\u30C1\u30A7\u30C3\u30AF\u30DC\u30C3\u30AF\u30B9",
  kindQuote: "\u5F15\u7528",
  kindCode: "\u30B3\u30FC\u30C9\u30D6\u30ED\u30C3\u30AF",
  kindTable: "\u8868",
  kindCallout: "\u30B3\u30FC\u30EB\u30A2\u30A6\u30C8",
  kindOther: "\u305D\u306E\u4ED6\uFF08\u6570\u5F0F\u30FB\u30B3\u30E1\u30F3\u30C8\u30FB\u6C34\u5E73\u7DDA\uFF09"
};

// src/plugin/i18n/index.ts
var translationsByLocale = {
  en,
  ja,
  ru,
  zh: zhCn,
  "zh-cn": zhCn,
  "zh-hk": zhCn,
  "zh-tw": zhCn
};
function detectLanguage(api) {
  const language = typeof api.getLanguage === "function" ? api.getLanguage() : api.moment.locale();
  return language.trim().toLowerCase();
}
function selectTranslations(language) {
  var _a, _b;
  const normalizedLanguage = language.trim().toLowerCase();
  return (_b = (_a = translationsByLocale[normalizedLanguage]) != null ? _a : translationsByLocale[normalizedLanguage.split("-")[0]]) != null ? _b : en;
}
var displayLanguage = "auto";
function setDisplayLanguage(language) {
  displayLanguage = language;
}
function t() {
  return selectTranslations(displayLanguage === "auto" ? detectLanguage(obsidian) : displayLanguage);
}

// src/shared/constants.ts
var DEFAULT_HANDLE_SIZE_PX = 20;
var MIN_HANDLE_SIZE_PX = 10;
var MAX_HANDLE_SIZE_PX = 40;
var HANDLE_CORE_SIZE_RATIO = 0.5;
var GRIP_DOTS_CORE_SIZE_RATIO = 0.8;

// src/plugin/block-menu-items.ts
var HEADING_LEVELS = [1, 2, 3, 4, 5, 6];
var BUILTIN_OPTIONS = {
  heading: HEADING_LEVELS.map((level) => ({
    id: `heading-${level}`,
    target: { type: BlockType.Heading, level },
    icon: `heading-${level}`,
    labelKey: "blockMenuHeading",
    level
  })),
  list: [
    {
      id: "list-unordered",
      target: { type: BlockType.ListItem, markerType: "unordered" },
      labelKey: "blockMenuBulletList",
      icon: "list"
    },
    {
      id: "list-ordered",
      target: { type: BlockType.ListItem, markerType: "ordered" },
      labelKey: "blockMenuNumberedList",
      icon: "list-ordered"
    },
    {
      id: "list-task",
      target: { type: BlockType.ListItem, markerType: "task" },
      labelKey: "blockMenuTaskList",
      icon: "list-checks"
    }
  ],
  callout: [
    {
      id: "callout-note",
      target: { template: "> [!note]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutNote",
      icon: "pencil"
    },
    {
      id: "callout-abstract",
      target: { template: "> [!abstract]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutAbstract",
      icon: "clipboard-list"
    },
    {
      id: "callout-info",
      target: { template: "> [!info]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutInfo",
      icon: "info"
    },
    {
      id: "callout-todo",
      target: { template: "> [!todo]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutTodo",
      icon: "check-circle-2"
    },
    {
      id: "callout-tip",
      target: { template: "> [!tip]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutTip",
      icon: "lightbulb"
    },
    {
      id: "callout-success",
      target: { template: "> [!success]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutSuccess",
      icon: "check"
    },
    {
      id: "callout-question",
      target: { template: "> [!question]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutQuestion",
      icon: "help-circle"
    },
    {
      id: "callout-warning",
      target: { template: "> [!warning]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutWarning",
      icon: "alert-triangle"
    },
    {
      id: "callout-failure",
      target: { template: "> [!failure]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutFailure",
      icon: "x"
    },
    {
      id: "callout-danger",
      target: { template: "> [!danger]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutDanger",
      icon: "zap"
    },
    {
      id: "callout-bug",
      target: { template: "> [!bug]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutBug",
      icon: "bug"
    },
    {
      id: "callout-example",
      target: { template: "> [!example]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutExample",
      icon: "list"
    },
    {
      id: "callout-quote",
      target: { template: "> [!quote]\n${content}", linePrefix: "> " },
      labelKey: "blockMenuCalloutQuote",
      icon: "quote"
    }
  ]
};
var BLOCK_MENU_ACTIONS = {
  "copy-link": {
    icon: "link",
    labelKey: "blockMenuCopyLink",
    failureKey: "blockMenuCopyLinkFailed",
    settingKey: "enableActionCopyLink"
  },
  copy: {
    icon: "copy",
    labelKey: "blockMenuCopy",
    failureKey: "blockMenuCopyFailed",
    settingKey: "enableActionCopy"
  },
  cut: {
    icon: "scissors",
    labelKey: "blockMenuCut",
    failureKey: "blockMenuCutFailed",
    settingKey: "enableActionCut"
  },
  delete: {
    icon: "trash-2",
    labelKey: "blockMenuDelete",
    failureKey: "blockMenuDeleteFailed",
    settingKey: "enableActionDelete",
    warning: true
  }
};
var DEFAULT_BLOCK_MENU_ORDERS = {
  root: [
    "paragraph",
    "heading",
    "list",
    "quote",
    "callout",
    "code-block",
    "math-block",
    "mermaid",
    "comment",
    "custom"
  ],
  heading: BUILTIN_OPTIONS.heading.map((option) => option.id),
  list: BUILTIN_OPTIONS.list.map((option) => option.id),
  callout: BUILTIN_OPTIONS.callout.map((option) => option.id),
  custom: [],
  actions: ["copy-link", "copy", "cut", "delete"]
};
function getBlockMenuEntries(settings) {
  const i = t();
  const builtinOptions = (group) => BUILTIN_OPTIONS[group].map((option) => ({
    id: option.id,
    target: option.target,
    icon: option.icon,
    label: option.level === void 0 ? i[option.labelKey] : `${i[option.labelKey]} ${option.level}`
  }));
  const items = {
    paragraph: {
      id: "paragraph",
      target: { type: BlockType.Paragraph },
      label: i.blockMenuParagraph,
      icon: BLOCK_TYPE_ICONS[BlockType.Paragraph]
    },
    heading: {
      id: "heading",
      label: i.blockMenuHeading,
      icon: BLOCK_TYPE_ICONS[BlockType.Heading],
      options: builtinOptions("heading")
    },
    list: {
      id: "list",
      label: i.blockMenuList,
      icon: BLOCK_TYPE_ICONS[BlockType.ListItem],
      options: builtinOptions("list")
    },
    quote: {
      id: "quote",
      target: { type: BlockType.Blockquote },
      label: i.blockMenuQuote,
      icon: BLOCK_TYPE_ICONS[BlockType.Blockquote]
    },
    callout: {
      id: "callout",
      label: i.blockMenuCallout,
      icon: BLOCK_TYPE_ICONS[BlockType.Callout],
      options: builtinOptions("callout")
    },
    "code-block": {
      id: "code-block",
      target: { type: BlockType.CodeBlock },
      label: i.blockMenuCodeBlock,
      icon: BLOCK_TYPE_ICONS[BlockType.CodeBlock]
    },
    "math-block": {
      id: "math-block",
      target: { type: BlockType.MathBlock },
      label: i.blockMenuMathBlock,
      icon: BLOCK_TYPE_ICONS[BlockType.MathBlock]
    },
    mermaid: {
      id: "mermaid",
      target: { template: "```mermaid\n${content}\n```" },
      label: i.blockMenuMermaid,
      icon: "workflow"
    },
    comment: {
      id: "comment",
      target: { type: BlockType.Comment },
      label: i.blockMenuComment,
      icon: BLOCK_TYPE_ICONS[BlockType.Comment]
    },
    custom: {
      id: "custom",
      label: i.blockMenuCustom,
      icon: "sparkles",
      options: settings.customBlockStyles.map((style) => ({
        id: style.id,
        target: style,
        label: style.label,
        icon: style.icon,
        style
      }))
    }
  };
  for (const entry of Object.values(items)) {
    if ("options" in entry) {
      const options = new Map(entry.options.map((option) => [option.id, option]));
      entry.options = settings.blockMenuOrders[entry.id].map((id) => {
        const option = options.get(id);
        if (!option) throw new Error(`Dragger: unknown ${entry.id} menu item "${id}"`);
        return option;
      });
    }
  }
  return settings.blockMenuOrders.root.map((id) => items[id]);
}

// src/plugin/settings-types.ts
var HANDLE_KIND_SETTINGS = {
  paragraph: "showHandleParagraph",
  heading: "showHandleHeading",
  bullet: "showHandleBullet",
  ordered: "showHandleOrdered",
  task: "showHandleTask",
  quote: "showHandleQuote",
  code: "showHandleCode",
  table: "showHandleTable",
  callout: "showHandleCallout",
  other: "showHandleOther"
};
var NUMERIC_SETTING_RANGES = {
  handleSize: { min: MIN_HANDLE_SIZE_PX, max: MAX_HANDLE_SIZE_PX, step: 1 },
  handleOpacity: { min: 0, max: 100, step: 5 },
  handleHoverOpacity: { min: 0, max: 100, step: 5 },
  handleHorizontalOffsetPx: { min: -80, max: 80, step: 1 },
  mobileDragLongPressMs: { min: 50, max: 800, step: 10 },
  mouseRangeSelectLongPressMs: { min: 50, max: 2e3, step: 10 },
  autoScrollEdgeZonePx: { min: 20, max: 200, step: 4 },
  autoScrollMaxSpeedPx: { min: 4, max: 60, step: 2 }
};
var DEFAULT_SETTINGS = {
  displayLanguage: "ja",
  handleColorMode: "theme",
  handleColor: "#8a8a8a",
  handleVisibility: "always",
  handleIcon: "grip-dots",
  enableHandleCapsule: true,
  customHandleIcon: "grip-vertical",
  handleSize: DEFAULT_HANDLE_SIZE_PX,
  handleOpacity: 40,
  handleHoverOpacity: 100,
  showBlockTypeIcon: true,
  autoAdjustHandlePosition: true,
  listOnlyMode: false,
  showHandleParagraph: true,
  showHandleHeading: true,
  showHandleBullet: true,
  showHandleOrdered: true,
  showHandleTask: true,
  showHandleQuote: true,
  showHandleCode: true,
  showHandleTable: true,
  showHandleCallout: true,
  showHandleOther: true,
  indicatorColorMode: "theme",
  indicatorColor: "#7a7a7a",
  enableMultiLineSelection: true,
  mobileDragLongPressMs: 200,
  // Slightly longer than drag-arm so multi-select is intentional, not accidental.
  mouseRangeSelectLongPressMs: 700,
  autoScrollEdgeZonePx: 60,
  autoScrollMaxSpeedPx: 12,
  disableMobileDragModeAfterDrop: true,
  enableMobileTextLongPressDrag: true,
  mobileDragModeToggleEnabled: true,
  enableBlockSelectionHighlight: true,
  selectionVisualStyle: "subtle",
  handleHorizontalOffsetPx: 0,
  handleGutterPosition: "left",
  customBlockStyles: [],
  enableActionCopyLink: true,
  enableActionCopy: true,
  enableActionCut: true,
  enableActionDelete: true,
  blockMenuOrders: {
    root: [...DEFAULT_BLOCK_MENU_ORDERS.root],
    heading: [...DEFAULT_BLOCK_MENU_ORDERS.heading],
    list: [...DEFAULT_BLOCK_MENU_ORDERS.list],
    callout: [...DEFAULT_BLOCK_MENU_ORDERS.callout],
    custom: [],
    actions: [...DEFAULT_BLOCK_MENU_ORDERS.actions]
  }
};

// src/plugin/settings.ts
var HANDLE_KIND_LABELS = {
  paragraph: "kindParagraph",
  heading: "kindHeading",
  bullet: "kindBullet",
  ordered: "kindOrdered",
  task: "kindTask",
  quote: "kindQuote",
  code: "kindCode",
  table: "kindTable",
  callout: "kindCallout",
  other: "kindOther"
};
function setMenuItemIcon(row, icon) {
  let iconSlot = row.querySelector(":scope > .setting-item-icon");
  if (!iconSlot) {
    iconSlot = row.ownerDocument.win.createDiv();
    iconSlot.className = "setting-item-icon";
    row.insertBefore(iconSlot, row.firstChild);
  }
  (0, import_obsidian3.setIcon)(iconSlot, icon);
}
function renderMenuPageIcons(container, pages) {
  if (!container.isConnected) return;
  const rows = Array.from(container.querySelectorAll(".setting-item.mod-navigable"));
  if (rows.length === 0) return;
  for (const page of pages) {
    const row = rows.find((item) => {
      var _a;
      return ((_a = item.querySelector(".setting-item-name")) == null ? void 0 : _a.textContent) === page.name;
    });
    if (!row) throw new Error(`Dragger: settings page "${page.name}" is missing`);
    setMenuItemIcon(row, page.icon);
  }
}
function menuRow(option, editStyle) {
  const { style } = option;
  return {
    name: option.label,
    icon: option.icon,
    ...style ? { action: () => editStyle(style) } : {}
  };
}
var IconSuggestModal = class extends import_obsidian3.FuzzySuggestModal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    this.setPlaceholder(t().customHandleIconSearch);
  }
  getItems() {
    return Array.from(new Set((0, import_obsidian3.getIconIds)().map((id) => id.startsWith("lucide-") ? id.slice(7) : id))).sort();
  }
  getItemText(item) {
    return item;
  }
  renderSuggestion(match, el) {
    el.addClass("dge-handle-icon-suggestion");
    (0, import_obsidian3.setIcon)(el.createSpan(), match.item);
    super.renderSuggestion(match, el.createSpan());
  }
  onChooseItem(item) {
    this.onChoose(item);
  }
};
var CustomBlockStyleModal = class extends import_obsidian3.Modal {
  constructor(app, style, isNew, onSave) {
    var _a;
    super(app);
    this.style = { ...style, linePrefix: (_a = style.linePrefix) != null ? _a : "" };
    this.isNew = isNew;
    this.onSave = onSave;
  }
  onOpen() {
    var _a;
    const i = t();
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl("h2", { text: this.isNew ? i.customStyleModalTitleNew : i.customStyleModalTitleEdit });
    new import_obsidian3.Setting(contentEl).setName(i.customStyleLabel).setDesc(i.customStyleLabelDesc).addText(
      (text) => text.setValue(this.style.label).onChange((val) => {
        this.style.label = val;
      })
    );
    let iconInput = null;
    const iconSetting = new import_obsidian3.Setting(contentEl).setName(i.customStyleIcon).setDesc(i.customStyleIconDesc);
    iconSetting.addExtraButton((btn) => {
      btn.setIcon(this.style.icon).setTooltip(i.customStyleChooseIcon).onClick(() => {
        new IconSuggestModal(this.app, (chosenIcon) => {
          this.style.icon = chosenIcon;
          btn.setIcon(chosenIcon);
          iconInput == null ? void 0 : iconInput.setValue(chosenIcon);
        }).open();
      });
    });
    iconSetting.addText((text) => {
      iconInput = text;
      text.setValue(this.style.icon).onChange((val) => {
        this.style.icon = val.trim();
      });
    });
    new import_obsidian3.Setting(contentEl).setName(i.customStyleTemplate).setDesc(i.customStyleTemplateDesc).addTextArea(
      (text) => text.setValue(this.style.template).onChange((val) => {
        this.style.template = val;
      })
    );
    const variables = Object.entries((_a = this.style.variables) != null ? _a : {}).map(([name, value]) => ({ name, value }));
    const variableHeading = new import_obsidian3.Setting(contentEl).setName(i.customStyleVariables).setHeading();
    const variableList = contentEl.createDiv();
    const renderVariables = () => {
      variableList.empty();
      for (const variable of variables) {
        new import_obsidian3.Setting(variableList).addText(
          (text) => text.setPlaceholder(i.customStyleVariableName).setValue(variable.name).onChange((value) => {
            variable.name = value;
          })
        ).addText(
          (text) => text.setPlaceholder(i.customStyleVariableValue).setValue(variable.value).onChange((value) => {
            variable.value = value;
          })
        ).addExtraButton(
          (button) => button.setIcon("trash-2").setTooltip(i.customStyleRemoveVariable).onClick(() => {
            variables.splice(variables.indexOf(variable), 1);
            renderVariables();
          })
        );
      }
    };
    variableHeading.addExtraButton(
      (button) => button.setIcon("plus").setTooltip(i.customStyleAddVariable).onClick(() => {
        variables.push({ name: "", value: "" });
        renderVariables();
      })
    );
    renderVariables();
    new import_obsidian3.Setting(contentEl).setName(i.customStyleLinePrefix).setDesc(i.customStyleLinePrefixDesc).addText(
      (text) => {
        var _a2;
        return text.setPlaceholder(i.customStyleLinePrefixPlaceholder).setValue((_a2 = this.style.linePrefix) != null ? _a2 : "").onChange((val) => {
          this.style.linePrefix = val.length > 0 ? val : void 0;
        });
      }
    );
    new import_obsidian3.Setting(contentEl).addButton(
      (btn) => btn.setButtonText(i.customStyleSave).setCta().onClick(() => {
        const label = this.style.label.trim();
        if (!label) return;
        if (!this.style.template.includes("${content}")) {
          new import_obsidian3.Notice(i.customStyleTemplateRequired);
          return;
        }
        const names = variables.map((variable) => variable.name.trim());
        if (names.some((name) => !/^[a-zA-Z0-9_-]+$/.test(name) || name === "content") || new Set(names).size !== names.length) {
          new import_obsidian3.Notice(i.customStyleInvalidVariables);
          return;
        }
        if (variables.length > 0) {
          this.style.variables = Object.fromEntries(
            variables.map((variable, index) => [names[index], variable.value])
          );
        } else {
          delete this.style.variables;
        }
        this.style.label = label;
        this.onSave(this.style);
        this.close();
      })
    ).addButton(
      (btn) => btn.setButtonText(i.customStyleCancel).onClick(() => {
        this.close();
      })
    );
  }
  onClose() {
    this.contentEl.empty();
  }
};
var DragNDropSettingTab = class extends import_obsidian3.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  update() {
    super.update();
    renderMenuPageIcons(this.containerEl, [{ name: t().headingBlockMenu, icon: "menu" }]);
  }
  getSettingDefinitions() {
    const i = t();
    const numeric = (key, range, name, desc) => ({
      name,
      desc,
      control: {
        type: "slider",
        key,
        min: range.min,
        max: range.max,
        step: range.step
      }
    });
    const mobileOnly = () => import_obsidian3.Platform.isMobile && this.plugin.settings.enableMobileTextLongPressDrag;
    const menuList = (listId, items, heading) => ({
      type: "list",
      heading,
      items,
      onReorder: (oldIndex, newIndex) => {
        const order = this.plugin.settings.blockMenuOrders[listId];
        const moved = order[oldIndex];
        if (!moved || !Number.isInteger(oldIndex) || !Number.isInteger(newIndex) || newIndex < 0 || newIndex >= order.length) {
          throw new Error("Dragger: invalid menu reorder indices");
        }
        order.splice(oldIndex, 1);
        order.splice(newIndex, 0, moved);
        this.saveAndRefresh();
      }
    });
    const entries = getBlockMenuEntries(this.plugin.settings);
    const groupIcons = entries.flatMap(
      (entry) => "options" in entry ? [{ name: entry.label, icon: entry.icon }] : []
    );
    const groupLists = /* @__PURE__ */ new Map();
    const editStyle = (style) => {
      new CustomBlockStyleModal(this.app, style, false, (updated) => {
        const styles = this.plugin.settings.customBlockStyles;
        const index = styles.findIndex((candidate) => candidate.id === updated.id);
        if (index < 0) throw new Error("Dragger: custom style is missing");
        styles[index] = updated;
        this.saveAndRefresh();
      }).open();
    };
    for (const entry of entries) {
      if ("options" in entry) {
        const rows = entry.options.map((option) => menuRow(option, editStyle));
        groupLists.set(entry.id, menuList(entry.id, rows));
      }
    }
    const customList = groupLists.get("custom");
    customList.onDelete = (index) => {
      const settings = this.plugin.settings;
      const id = settings.blockMenuOrders.custom[index];
      const styleIndex = settings.customBlockStyles.findIndex((style) => style.id === id);
      if (styleIndex < 0) throw new Error("Dragger: custom style is missing");
      settings.blockMenuOrders.custom.splice(index, 1);
      settings.customBlockStyles.splice(styleIndex, 1);
      this.saveAndRefresh();
    };
    customList.addItem = {
      name: i.customBlockStylesAdd,
      action: () => {
        new CustomBlockStyleModal(
          this.app,
          { id: crypto.randomUUID(), label: "", icon: "box", category: "custom", template: "${content}" },
          true,
          (created) => {
            this.plugin.settings.customBlockStyles.push(created);
            this.plugin.settings.blockMenuOrders.custom.push(created.id);
            this.saveAndRefresh();
          }
        ).open();
      }
    };
    const menuRows = entries.map(
      (entry) => "options" in entry ? { type: "page", name: entry.label, items: [groupLists.get(entry.id)] } : menuRow(entry, editStyle)
    );
    const handleHookIndex = entries.findIndex((entry) => "target" in entry);
    if (handleHookIndex < 0) throw new Error("Dragger: block menu has no conversion items");
    const handleHook = menuRows[handleHookIndex];
    handleHook.render = (setting, group) => {
      setMenuItemIcon(setting.settingEl, entries[handleHookIndex].icon);
      group.listEl.win.queueMicrotask(() => {
        if (!group.listEl.isConnected) return;
        renderMenuPageIcons(group.listEl, groupIcons);
        const sourceHandle = group.listEl.querySelector(".mod-drag-handle");
        if (!sourceHandle) throw new Error("Dragger: native menu reorder handle is missing");
        for (const row of Array.from(group.listEl.querySelectorAll(":scope > .setting-item"))) {
          if (row.querySelector(".mod-drag-handle")) continue;
          const control = row.querySelector(".setting-item-control");
          if (!control) throw new Error("Dragger: native menu row control is missing");
          const handle = sourceHandle.cloneNode(true);
          handle.addEventListener("click", (event) => event.stopPropagation());
          control.appendChild(handle);
        }
      });
    };
    const actionRows = this.plugin.settings.blockMenuOrders.actions.map((actionId) => {
      const def = BLOCK_MENU_ACTIONS[actionId];
      if (!def) throw new Error(`Dragger: unknown action item "${actionId}"`);
      return {
        name: i[def.labelKey],
        icon: def.icon,
        render: (setting) => {
          setMenuItemIcon(setting.settingEl, def.icon);
          setting.addToggle((toggle) => {
            toggle.setValue(Boolean(this.plugin.settings[def.settingKey])).onChange((value) => {
              this.plugin.settings[def.settingKey] = value;
              void this.plugin.saveSettings().catch((error) => {
                console.error("Dragger: failed to save settings", error);
              });
            });
          });
        }
      };
    });
    return [
      {
        type: "page",
        name: i.headingAppearance,
        items: [
          {
            name: i.handleIcon,
            desc: i.handleIconDesc,
            control: {
              type: "dropdown",
              key: "handleIcon",
              options: {
                "grip-dots": i.iconGripDots,
                dot: i.iconDot,
                "grip-lines": i.iconGripLines,
                square: i.iconSquare,
                custom: i.optionCustom
              }
            }
          },
          {
            name: i.enableHandleCapsule,
            desc: i.enableHandleCapsuleDesc,
            control: { type: "toggle", key: "enableHandleCapsule" }
          },
          {
            name: i.showBlockTypeIcon,
            desc: i.showBlockTypeIconDesc,
            visible: () => this.plugin.settings.enableHandleCapsule,
            control: { type: "toggle", key: "showBlockTypeIcon" }
          },
          {
            name: i.customHandleIcon,
            desc: this.plugin.settings.customHandleIcon,
            visible: () => this.plugin.settings.handleIcon === "custom",
            action: () => {
              new IconSuggestModal(this.app, (iconId) => {
                void this.setControlValue("customHandleIcon", iconId).then(() => this.update()).catch((error) => {
                  console.error("Dragger: failed to save custom handle icon", error);
                });
              }).open();
            }
          },
          {
            name: i.handleColor,
            desc: i.handleColorDesc,
            control: {
              type: "dropdown",
              key: "handleColorMode",
              options: { theme: i.optionTheme, custom: i.optionCustom }
            }
          },
          {
            name: i.handleColor,
            desc: i.handleColorDesc,
            visible: () => this.plugin.settings.handleColorMode === "custom",
            control: { type: "color", key: "handleColor" }
          },
          numeric("handleSize", NUMERIC_SETTING_RANGES.handleSize, i.handleSize, i.handleSizeDesc),
          numeric(
            "handleOpacity",
            NUMERIC_SETTING_RANGES.handleOpacity,
            i.handleOpacity,
            i.handleOpacityDesc
          ),
          numeric(
            "handleHoverOpacity",
            NUMERIC_SETTING_RANGES.handleHoverOpacity,
            i.handleHoverOpacity,
            i.handleHoverOpacityDesc
          ),
          {
            name: i.handleVisibility,
            desc: i.handleVisibilityDesc,
            control: {
              type: "dropdown",
              key: "handleVisibility",
              options: { always: i.optionAlways, hover: i.optionHover, hidden: i.optionHidden }
            }
          },
          {
            name: i.handleGutterPosition,
            desc: i.handleGutterPositionDesc,
            control: {
              type: "dropdown",
              key: "handleGutterPosition",
              options: { left: i.optionLeft, right: i.optionRight }
            }
          },
          {
            name: i.autoAdjustHandlePosition,
            desc: i.autoAdjustHandlePositionDesc,
            control: { type: "toggle", key: "autoAdjustHandlePosition" }
          },
          numeric(
            "handleHorizontalOffsetPx",
            NUMERIC_SETTING_RANGES.handleHorizontalOffsetPx,
            i.handleOffset,
            i.handleOffsetDesc
          ),
          {
            name: i.selectionVisualStyle,
            desc: i.selectionVisualStyleDesc,
            control: {
              type: "dropdown",
              key: "selectionVisualStyle",
              options: {
                outline: i.optionBlockSelectionVisualOutline,
                subtle: i.optionBlockSelectionVisualSubtle,
                filled: i.optionBlockSelectionVisualFilled
              }
            }
          },
          {
            name: i.enableBlockSelectionHighlight,
            desc: i.enableBlockSelectionHighlightDesc,
            control: { type: "toggle", key: "enableBlockSelectionHighlight" }
          },
          {
            name: i.indicatorColor,
            desc: i.indicatorColorDesc,
            control: {
              type: "dropdown",
              key: "indicatorColorMode",
              options: { theme: i.optionTheme, custom: i.optionCustom }
            }
          },
          {
            name: i.indicatorColor,
            desc: i.indicatorColorDesc,
            visible: () => this.plugin.settings.indicatorColorMode === "custom",
            control: { type: "color", key: "indicatorColor" }
          }
        ]
      },
      {
        type: "page",
        name: i.headingHandleTargets,
        items: [
          {
            name: i.listOnlyMode,
            desc: i.listOnlyModeDesc,
            control: { type: "toggle", key: "listOnlyMode" }
          },
          ...HANDLE_BLOCK_KINDS.map(
            (kind) => ({
              name: i[HANDLE_KIND_LABELS[kind]],
              control: {
                type: "toggle",
                key: HANDLE_KIND_SETTINGS[kind],
                disabled: () => this.plugin.settings.listOnlyMode
              }
            })
          )
        ]
      },
      {
        type: "page",
        name: i.headingBehavior,
        items: [
          {
            name: i.multiLineSelection,
            desc: i.multiLineSelectionDesc,
            control: { type: "toggle", key: "enableMultiLineSelection" }
          },
          numeric(
            "mobileDragLongPressMs",
            NUMERIC_SETTING_RANGES.mobileDragLongPressMs,
            i.mobileDragLongPressMs,
            i.mobileDragLongPressMsDesc
          ),
          numeric(
            "mouseRangeSelectLongPressMs",
            NUMERIC_SETTING_RANGES.mouseRangeSelectLongPressMs,
            i.mouseRangeSelectLongPressMs,
            i.mouseRangeSelectLongPressMsDesc
          ),
          numeric(
            "autoScrollEdgeZonePx",
            NUMERIC_SETTING_RANGES.autoScrollEdgeZonePx,
            i.autoScrollEdgeZonePx,
            i.autoScrollEdgeZonePxDesc
          ),
          numeric(
            "autoScrollMaxSpeedPx",
            NUMERIC_SETTING_RANGES.autoScrollMaxSpeedPx,
            i.autoScrollMaxSpeedPx,
            i.autoScrollMaxSpeedPxDesc
          ),
          {
            name: i.mobileTextLongPressDrag,
            desc: i.mobileTextLongPressDragDesc,
            control: {
              type: "toggle",
              key: "enableMobileTextLongPressDrag",
              disabled: () => !import_obsidian3.Platform.isMobile
            }
          },
          {
            name: i.disableMobileDragModeAfterDrop,
            desc: i.disableMobileDragModeAfterDropDesc,
            visible: mobileOnly,
            control: { type: "toggle", key: "disableMobileDragModeAfterDrop" }
          },
          {
            name: i.optionMobileDragModeToggleViewAction,
            visible: mobileOnly,
            control: { type: "toggle", key: "mobileDragModeToggleEnabled" }
          }
        ]
      },
      {
        type: "page",
        name: i.headingBlockMenu,
        items: [
          menuList("root", menuRows, i.headingBlockConversions),
          menuList("actions", actionRows, i.headingBlockActions)
        ]
      },
      {
        name: i.displayLanguage,
        desc: i.displayLanguageDesc,
        control: {
          type: "dropdown",
          key: "displayLanguage",
          options: { ja: "\u65E5\u672C\u8A9E", en: "English", auto: i.optionLanguageAuto }
        }
      }
    ];
  }
  saveAndRefresh() {
    void this.plugin.saveSettings().then(() => this.update()).catch((error) => {
      console.error("Dragger: failed to save settings", error);
    });
  }
  getControlValue(key) {
    return this.plugin.settings[key];
  }
  async setControlValue(key, value) {
    if (key === "displayLanguage") {
      await this.plugin.changeDisplayLanguage(value);
      this.update();
      return;
    }
    this.plugin.settings[key] = value;
    await this.plugin.saveSettings();
  }
};

// src/plugin/settings-presentation.ts
var import_obsidian4 = require("obsidian");
function settingsPresentation(settings, state) {
  const visibility = settings.handleVisibility;
  const offset = settings.handleGutterPosition === "right" ? -settings.handleHorizontalOffsetPx : settings.handleHorizontalOffsetPx;
  const handleColor = settings.handleColorMode === "theme" ? "var(--interactive-accent)" : settings.handleColor;
  const size = settings.handleSize;
  let customIcon = "";
  if (settings.handleIcon === "custom") {
    const icon = (0, import_obsidian4.getIcon)(settings.customHandleIcon);
    if (!icon) throw new Error(`Dragger: custom handle icon "${settings.customHandleIcon}" is not registered`);
    icon.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    customIcon = `url("data:image/svg+xml,${encodeURIComponent(icon.outerHTML)}")`;
  }
  return {
    classes: {
      "dge-handles-always": visibility === "always",
      "dge-handles-hidden": visibility === "hidden",
      "dge-simple-handles": !settings.enableHandleCapsule,
      "dge-hide-type-icon": !settings.showBlockTypeIcon,
      ...Object.fromEntries(
        HANDLE_BLOCK_KINDS.map((kind) => [
          `dge-hide-${kind}`,
          settings.listOnlyMode ? !LIST_BLOCK_KINDS.includes(kind) : !settings[HANDLE_KIND_SETTINGS[kind]]
        ])
      ),
      "dge-mobile-handles-hidden": state.isMobile && !settings.enableMobileTextLongPressDrag,
      "dge-mobile-drag-mode-enabled": state.mobileDragModeEnabled
    },
    attributes: {
      [DRAG_SOURCE_STYLE_ATTR]: settings.selectionVisualStyle,
      [DRAG_SOURCE_HIGHLIGHT_ATTR]: settings.enableBlockSelectionHighlight ? "on" : "off",
      [HANDLE_ICON_ATTR]: settings.handleIcon
    },
    cssProps: {
      "--dge-handle-horizontal-offset-px": `${offset}px`,
      "--dge-handle-color": handleColor,
      "--dge-handle-color-hover": handleColor,
      // Theme mode: leave the variable unset so the drop indicator falls
      // back to the same accent-derived color as the source highlight
      // edge (--dge-drag-source-border) in the stylesheet.
      "--dge-drop-indicator-color": settings.indicatorColorMode === "custom" ? settings.indicatorColor : "",
      "--dge-handle-size": `${size}px`,
      "--dge-handle-opacity": `${settings.handleOpacity / 100}`,
      "--dge-handle-hover-opacity": `${settings.handleHoverOpacity / 100}`,
      "--dge-handle-core-size": `${Math.round(size * HANDLE_CORE_SIZE_RATIO)}px`,
      "--dge-grip-dots-core-size": `${Math.round(size * GRIP_DOTS_CORE_SIZE_RATIO)}px`,
      "--dge-custom-handle-icon": customIcon
    }
  };
}
var SettingsPresenter = class {
  constructor() {
    this.documents = /* @__PURE__ */ new Set();
    this.presentation = null;
  }
  /** Presents the settings in a document hosting a Dragger editor. Cheap to repeat. */
  presentIn(doc) {
    if (this.documents.has(doc)) return;
    this.forgetClosedDocuments();
    this.documents.add(doc);
    if (this.presentation !== null) show(doc.body, this.presentation);
  }
  update(presentation) {
    this.presentation = presentation;
    this.forgetClosedDocuments();
    for (const doc of this.documents) show(doc.body, presentation);
  }
  /** Removes the presentation from every document, and presents nothing until the next update. */
  clear() {
    const presentation = this.presentation;
    if (presentation !== null) {
      for (const doc of this.documents) {
        const body = doc.body;
        for (const name of Object.keys(presentation.classes)) body.classList.remove(name);
        for (const name of Object.keys(presentation.attributes)) body.removeAttribute(name);
        for (const name of Object.keys(presentation.cssProps)) body.style.removeProperty(name);
      }
    }
    this.documents.clear();
    this.presentation = null;
  }
  // A closed pop-out window, or a card that stopped editing.
  forgetClosedDocuments() {
    for (const doc of this.documents) {
      if (doc.defaultView === null) this.documents.delete(doc);
    }
  }
};
function show(body, presentation) {
  for (const [name, on] of Object.entries(presentation.classes)) body.classList.toggle(name, on);
  for (const [name, value] of Object.entries(presentation.attributes)) body.setAttribute(name, value);
  for (const [name, value] of Object.entries(presentation.cssProps)) {
    if (value === "") body.style.removeProperty(name);
    else body.style.setProperty(name, value);
  }
}

// src/plugin/settings-migrations.ts
var SCHEMA_VERSION_KEY = "schemaVersion";
var CURRENT_SCHEMA_VERSION = 16;
var MIGRATIONS = [
  // v0 -> v1: consolidate legacy field shapes from versions before the
  // migration system existed.
  (data) => {
    const next = { ...data };
    if ("alwaysShowHandles" in next && !("handleVisibility" in next)) {
      next.handleVisibility = next.alwaysShowHandles ? "always" : "hover";
    }
    delete next.alwaysShowHandles;
    if (next.selectionVisualStyle === "none") {
      next.selectionVisualStyle = "outline";
      if (!("enableBlockSelectionHighlight" in next)) {
        next.enableBlockSelectionHighlight = false;
      }
    }
    delete next.requireMobileDragMode;
    return next;
  },
  // v1 -> v2: retune auto-scroll defaults. Existing installs persisted a
  // complete data.json on load, so legacy default values need an explicit
  // migration; custom values are left untouched.
  (data) => {
    const next = { ...data };
    if (next.autoScrollEdgeZonePx === 88) {
      next.autoScrollEdgeZonePx = DEFAULT_SETTINGS.autoScrollEdgeZonePx;
    }
    if (next.autoScrollMaxSpeedPx === 22) {
      next.autoScrollMaxSpeedPx = DEFAULT_SETTINGS.autoScrollMaxSpeedPx;
    }
    return next;
  },
  // v2 -> v3: reduce accidental desktop multi-select entry during normal
  // handle drag. Existing installs persisted the old default value, so only
  // migrate that value and preserve custom timings.
  (data) => {
    const next = { ...data };
    if (next.mouseRangeSelectLongPressMs === 260) {
      next.mouseRangeSelectLongPressMs = 500;
    }
    return next;
  },
  // v3 -> v4: remove the old cross-file drag toggle and its implementation.
  (data) => {
    const next = { ...data };
    delete next.enableCrossFileDrag;
    return next;
  },
  // v4 -> v5: drop unused multiLineSelectionLongPressMs. Multi-select timing
  // is mouseRangeSelectLongPressMs; mobile drag arm is mobileDragLongPressMs.
  (data) => {
    const next = { ...data };
    delete next.multiLineSelectionLongPressMs;
    return next;
  },
  // v5 -> v6: lengthen default multi-select hold so it is harder to enter by
  // accident after the mobile drag-arm threshold. Preserve custom values.
  (data) => {
    const next = { ...data };
    if (next.mouseRangeSelectLongPressMs === 500) {
      next.mouseRangeSelectLongPressMs = DEFAULT_SETTINGS.mouseRangeSelectLongPressMs;
    }
    return next;
  },
  // v6 -> v7: the single-value mobile drag mode toggle location collapsed to
  // a boolean. A persisted array is kept (any 'view-action' entry means on);
  // the legacy key is dropped in favour of mobileDragModeToggleEnabled. If
  // the legacy key is absent the default applies.
  (data) => {
    const next = { ...data };
    if ("mobileDragModeToggleLocations" in next) {
      const raw = next.mobileDragModeToggleLocations;
      next.mobileDragModeToggleEnabled = Array.isArray(raw) ? raw.includes("view-action") : Boolean(raw);
      delete next.mobileDragModeToggleLocations;
    }
    return next;
  },
  // v7 -> v8: add customBlockStyles if missing.
  (data) => {
    const next = { ...data };
    if (!("customBlockStyles" in next) || !Array.isArray(next.customBlockStyles)) {
      next.customBlockStyles = [...DEFAULT_SETTINGS.customBlockStyles];
    }
    return next;
  },
  // v8 -> v9: Callouts are built-in menu entries. Remove only unchanged
  // seeded styles; keep user edits and user-created Callout templates.
  (data) => {
    const next = { ...data };
    const legacyCallouts = [
      { type: "note", label: "Note", icon: "pencil" },
      { type: "tip", label: "Tip", icon: "lightbulb" },
      { type: "warning", label: "Warning", icon: "alert-triangle" }
    ].map(({ type, label, icon }) => ({
      id: `callout-${type}`,
      label,
      icon,
      category: "callout",
      template: `> [!${type}]
\${content}`,
      linePrefix: "> "
    }));
    if (Array.isArray(next.customBlockStyles)) {
      next.customBlockStyles = next.customBlockStyles.filter(
        (style) => !isRecord(style) || !legacyCallouts.some(
          (legacy) => Object.keys(style).length === Object.keys(legacy).length && Object.entries(legacy).every(([key, value]) => style[key] === value)
        )
      );
    }
    return next;
  },
  // v9 -> v10: persist the root menu order without changing custom styles.
  (data) => ({ ...data, blockMenuOrder: [...DEFAULT_BLOCK_MENU_ORDERS.root] }),
  // v10 -> v11: only block types can be reordered. Actions stay fixed.
  (data) => ({
    ...data,
    blockMenuOrder: Array.isArray(data.blockMenuOrder) ? data.blockMenuOrder.filter(
      (id) => id !== "separator" && id !== "copy" && id !== "cut" && id !== "delete"
    ) : data.blockMenuOrder
  }),
  // v11 -> v12: one order map for root and child lists; custom styles are
  // identified by their persisted IDs instead of their array positions.
  (data) => {
    const next = { ...data };
    if (!("customBlockStyles" in next)) next.customBlockStyles = [];
    const orders = structuredClone(DEFAULT_SETTINGS.blockMenuOrders);
    if ("blockMenuOrder" in next) orders.root = next.blockMenuOrder;
    orders.custom = customStyleIds(next.customBlockStyles);
    next.blockMenuOrders = orders;
    delete next.blockMenuOrder;
    return next;
  },
  // v12 -> v13: runtime collapse alignment replaces the old default offset.
  // Preserve an explicitly customized offset while migrating the old default.
  (data) => {
    const next = { ...data };
    if (next.handleHorizontalOffsetPx === -8) {
      next.handleHorizontalOffsetPx = DEFAULT_SETTINGS.handleHorizontalOffsetPx;
    }
    return next;
  },
  // v13 -> v14: add actions list to blockMenuOrders.
  (data) => {
    const next = { ...data };
    if (isRecord(next.blockMenuOrders) && !("actions" in next.blockMenuOrders)) {
      next.blockMenuOrders = {
        ...next.blockMenuOrders,
        actions: ["copy-id", "copy", "cut", "delete"]
      };
    }
    return next;
  },
  // v14 -> v15: migrate copy-id to copy-link.
  (data) => {
    const next = { ...data };
    if (isRecord(next.blockMenuOrders) && Array.isArray(next.blockMenuOrders.actions)) {
      next.blockMenuOrders = {
        ...next.blockMenuOrders,
        actions: next.blockMenuOrders.actions.map(
          (id) => id === "copy-id" ? "copy-link" : id
        )
      };
    }
    if ("enableActionCopyId" in next) {
      next.enableActionCopyLink = next.enableActionCopyId;
      delete next.enableActionCopyId;
    }
    return next;
  },
  // v15 -> v16: expand built-in callouts and block types in blockMenuOrders.
  (data) => {
    const next = { ...data };
    if (isRecord(next.blockMenuOrders)) {
      const orders = { ...next.blockMenuOrders };
      if (Array.isArray(orders.root)) {
        const rawRoot = orders.root.filter((id) => typeof id === "string");
        const existing = new Set(rawRoot);
        const addedRoot = ["mermaid", "comment"].filter((id) => !existing.has(id));
        orders.root = [...rawRoot, ...addedRoot];
      }
      if (Array.isArray(orders.callout)) {
        const rawCallouts = orders.callout.filter((id) => typeof id === "string");
        const existing = new Set(rawCallouts);
        const addedCallouts = DEFAULT_BLOCK_MENU_ORDERS.callout.filter((id) => !existing.has(id));
        orders.callout = [...rawCallouts, ...addedCallouts];
      }
      next.blockMenuOrders = orders;
    }
    return next;
  }
];
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function customStyleIds(styles) {
  if (!Array.isArray(styles)) throw new Error("Dragger: custom block styles must be an array");
  const ids = styles.map((style) => {
    if (!isRecord(style) || typeof style.id !== "string" || !style.id) {
      throw new Error("Dragger: custom block styles must have non-empty IDs");
    }
    return style.id;
  });
  if (new Set(ids).size !== ids.length) throw new Error("Dragger: custom block style IDs must be unique");
  return ids;
}
function clampNumericSettings(settings) {
  for (const key of Object.keys(NUMERIC_SETTING_RANGES)) {
    const { min, max } = NUMERIC_SETTING_RANGES[key];
    const raw = settings[key];
    settings[key] = Number.isFinite(raw) ? Math.round(Math.min(max, Math.max(min, raw))) : DEFAULT_SETTINGS[key];
  }
}
function migrateSettings(saved) {
  const raw = isRecord(saved) ? { ...saved } : {};
  const storedVersion = raw[SCHEMA_VERSION_KEY];
  const fromVersion = typeof storedVersion === "number" ? storedVersion : 0;
  let data = raw;
  for (let v = fromVersion; v < CURRENT_SCHEMA_VERSION; v++) {
    data = MIGRATIONS[v](data);
  }
  const merged = {
    ...DEFAULT_SETTINGS,
    customBlockStyles: [...DEFAULT_SETTINGS.customBlockStyles],
    blockMenuOrders: structuredClone(DEFAULT_SETTINGS.blockMenuOrders),
    ...data,
    [SCHEMA_VERSION_KEY]: CURRENT_SCHEMA_VERSION
  };
  const expectedOrders = { ...DEFAULT_BLOCK_MENU_ORDERS, custom: customStyleIds(merged.customBlockStyles) };
  const orders = merged.blockMenuOrders;
  if (!isRecord(orders) || Object.keys(orders).length !== Object.keys(expectedOrders).length) {
    throw new Error("Dragger: menu orders must contain exactly the configured lists");
  }
  for (const [listId, expected] of Object.entries(expectedOrders)) {
    const order = orders[listId];
    const expectedIds = new Set(expected);
    if (!Array.isArray(order) || order.length !== expected.length || new Set(order).size !== expected.length || order.some((id) => typeof id !== "string" || !expectedIds.has(id))) {
      throw new Error(`Dragger: ${listId} menu order must contain each item exactly once`);
    }
  }
  clampNumericSettings(merged);
  return merged;
}

// src/plugin/mobile-toolbar-commands.ts
var import_obsidian8 = require("obsidian");

// src/plugin/block-type-menu.ts
var import_obsidian7 = require("obsidian");
var import_state9 = require("@codemirror/state");
var import_view9 = require("@codemirror/view");

// src/plugin/list-reorder.ts
var LIST_REORDER_ACTIONS = [
  "move-up",
  "move-down",
  "move-top",
  "move-bottom",
  "sort-asc",
  "sort-desc",
  "reverse"
];
function listGroupAt(doc, line, tabSize) {
  const own = parseLine2(doc.line(line).text, tabSize);
  const start = itemRange(doc, line, tabSize);
  if (!start || !isListLine2(own)) return null;
  const ordered = listMarkerType2(own) === "ordered";
  const isSibling = (text) => {
    const parsed = parseLine2(text, tabSize);
    return isListLine2(parsed) && parsed.quote.depth === own.quote.depth && parsed.indent.width === own.indent.width && listMarkerType2(parsed) === "ordered" === ordered;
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
function itemRange(doc, line, tabSize) {
  const block = detectBlock2(doc, line, { tabSize });
  return (block == null ? void 0 : block.type) === BlockType.ListItem && block.lines.startLine === line ? block.lines : null;
}
function previousSibling(doc, first, indent, isSibling, tabSize) {
  for (let line = first - 1; line >= 1; line--) {
    const { text } = doc.line(line);
    if (text.trim() === "") {
      if (line === first - 1) return null;
      continue;
    }
    if (isSibling(text)) {
      const range = itemRange(doc, line, tabSize);
      return (range == null ? void 0 : range.endLine) === first - 1 ? range : null;
    }
    const parsed = parseLine2(text, tabSize);
    if (parsed.quote.depth === 0 && parsed.indent.width <= indent) return null;
    if (parsed.quote.depth > 0 && isListLine2(parsed) && parsed.indent.width < indent) return null;
  }
  return null;
}
function canReorder(group, action) {
  if (group.items.length < 2) return false;
  if (action === "move-up" || action === "move-top") return group.index > 0;
  if (action === "move-down" || action === "move-bottom") return group.index < group.items.length - 1;
  return true;
}
function planListReorder(doc, group, action, tabSize) {
  const { items } = group;
  const order = newOrder(doc, group, action, tabSize);
  if (order.every((from, to) => from === to)) return null;
  const lines = [];
  const moves = [];
  const firstLine = items[0].startLine;
  order.forEach((from, to) => {
    const range = items[from];
    const head = doc.line(range.startLine).text;
    const renumbered = withNumberOf(head, doc.line(items[to].startLine).text, tabSize);
    moves.push({
      from: range,
      toStartLine: firstLine + lines.length,
      markerDelta: renumbered.length - head.length
    });
    lines.push(renumbered);
    for (let line = range.startLine + 1; line <= range.endLine; line++) lines.push(doc.line(line).text);
  });
  return {
    change: {
      from: doc.line(firstLine).from,
      to: doc.line(items[items.length - 1].endLine).to,
      insert: lines.join("\n")
    },
    moves
  };
}
function newOrder(doc, { items, index }, action, tabSize) {
  const order = items.map((_, i) => i);
  const moveTo = (target) => {
    if (target < 0 || target >= order.length) return order;
    order.splice(index, 1);
    order.splice(target, 0, index);
    return order;
  };
  switch (action) {
    case "move-up":
      return moveTo(index - 1);
    case "move-down":
      return moveTo(index + 1);
    case "move-top":
      return moveTo(0);
    case "move-bottom":
      return moveTo(order.length - 1);
    case "reverse":
      return order.reverse();
    case "sort-asc":
    case "sort-desc": {
      const collator = new Intl.Collator("ja", { numeric: true });
      const keys = items.map((item) => sortKey(doc.line(item.startLine).text, tabSize));
      const sign = action === "sort-asc" ? 1 : -1;
      return order.sort((a, b) => sign * collator.compare(keys[a], keys[b]));
    }
  }
}
function sortKey(text, tabSize) {
  return parseLine2(text, tabSize).body.replace(/^\[.\]\s+/u, "").replace(/!?\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, target, alias) => alias || target).replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|__|~~|==|[*`]/g, "").trim();
}
function withNumberOf(text, positionText, tabSize) {
  var _a;
  const parsed = parseLine2(text, tabSize);
  if (listMarkerType2(parsed) !== "ordered") return text;
  const number = (_a = /^\d+/.exec(listMarkerText2(parseLine2(positionText, tabSize)))) == null ? void 0 : _a[0];
  if (number === void 0) return text;
  const marker = listMarkerText2(parsed);
  const start = text.length - parsed.body.length - marker.length;
  return text.slice(0, start) + marker.replace(/^\d+/, number) + parsed.body;
}

// src/plugin/list-reorder-command.ts
var import_state7 = require("@codemirror/state");
var import_obsidian5 = require("obsidian");
function reorderList(view, line, action) {
  var _a;
  const { doc } = view.state;
  if (line > doc.lines) return "failed";
  const tabSize = view.state.facet(import_state7.EditorState.tabSize);
  const group = listGroupAt(doc, line, tabSize);
  if (!group) return "failed";
  const plan = planListReorder(doc, group, action, tabSize);
  if (!plan) return "unchanged";
  const app = (_a = view.state.field(import_obsidian5.editorInfoField, false)) == null ? void 0 : _a.app;
  restoreFoldsAfterReorder(app != null ? app : null, view, plan.moves, () => {
    view.dispatch({
      changes: plan.change,
      selection: movedSelection(view.state, plan),
      userEvent: "move.line",
      scrollIntoView: false
    });
  });
  return "reordered";
}
function movedSelection(state, { change, moves }) {
  const after = state.changes(change).apply(state.doc);
  const map = (pos) => {
    if (pos < change.from) return pos;
    if (pos > change.to) return pos + change.insert.length - (change.to - change.from);
    const line = state.doc.lineAt(pos);
    const move = moves.find(({ from }) => line.number >= from.startLine && line.number <= from.endLine);
    if (!move) return pos;
    const target = after.line(move.toStartLine + line.number - move.from.startLine);
    const shift = line.number === move.from.startLine ? move.markerDelta : 0;
    return target.from + Math.min(target.length, Math.max(0, pos - line.from + shift));
  };
  return import_state7.EditorSelection.create(
    state.selection.ranges.map((range) => import_state7.EditorSelection.range(map(range.anchor), map(range.head))),
    state.selection.mainIndex
  );
}

// src/plugin/block-type-commands.ts
var import_state8 = require("@codemirror/state");
var import_view8 = require("@codemirror/view");
var import_obsidian6 = require("obsidian");
function convertCurrentBlockType(view, conversion, lineNumber) {
  const block = getBlockAt(view, lineNumber);
  if (!block) return false;
  if ("template" in conversion) {
    const variables = { ...conversion.variables };
    Object.setPrototypeOf(variables, null);
    conversion = { ...conversion, variables };
  }
  const changes = planConvert({
    doc: view.state.doc,
    block,
    to: conversion
  });
  if (changes.length === 0) return false;
  view.dispatch({
    changes,
    scrollIntoView: false
  });
  return true;
}
function deleteCurrentBlock(view, lineNumber) {
  const block = getBlockAt(view, lineNumber);
  if (!block) return false;
  const result = planDelete({
    doc: view.state.doc,
    selection: selectOne2(block),
    tabSize: view.state.facet(import_state8.EditorState.tabSize)
  });
  if ("type" in result) return false;
  view.dispatch({
    changes: result.changes,
    scrollIntoView: false
  });
  return true;
}
async function copyBlockLink(view, lineNumber) {
  var _a, _b, _c;
  const block = getBlockAt(view, lineNumber);
  if (!block) return null;
  const doc = view.state.doc;
  const anchor = planBlockLinkAnchor(doc, block, { tabSize: view.state.facet(import_state8.EditorState.tabSize) });
  const id = (_a = anchor.existingId) != null ? _a : Math.random().toString(36).slice(2, 8);
  const info = view.state.field(import_obsidian6.editorInfoField, false);
  let linkText;
  if ((info == null ? void 0 : info.file) && ((_b = info.app) == null ? void 0 : _b.fileManager)) {
    linkText = info.app.fileManager.generateMarkdownLink(info.file, "", `#^${id}`);
  } else if ((_c = info == null ? void 0 : info.file) == null ? void 0 : _c.basename) {
    linkText = `[[${info.file.basename}#^${id}]]`;
  } else {
    linkText = `[[#^${id}]]`;
  }
  if (typeof navigator === "undefined" || !navigator.clipboard) return null;
  try {
    await navigator.clipboard.writeText(linkText);
    if (view.state.doc !== doc) return null;
    if (!anchor.existingId) {
      view.dispatch({
        changes: {
          from: anchor.insertion.from,
          insert: `${anchor.insertion.prefix}^${id}${anchor.insertion.suffix}`
        },
        scrollIntoView: false
      });
    }
    return linkText;
  } catch (e) {
    return null;
  }
}
async function copyCurrentBlock(view, lineNumber) {
  const block = getBlockAt(view, lineNumber);
  if (!block) return false;
  const from = view.state.doc.line(block.lines.startLine).from;
  const to = view.state.doc.line(block.lines.endLine).to;
  const text = view.state.doc.sliceString(from, to);
  if (typeof navigator === "undefined" || !navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    return false;
  }
}
async function cutCurrentBlock(view, lineNumber) {
  const copied = await copyCurrentBlock(view, lineNumber);
  if (!copied) return false;
  return deleteCurrentBlock(view, lineNumber);
}
function getBlockAt(view, lineNumber) {
  const resolved = lineNumber != null ? lineNumber : view.state.doc.lineAt(view.state.selection.main.head).number;
  return detectBlock2(view.state.doc, resolved, {
    tabSize: view.state.facet(import_state8.EditorState.tabSize)
  });
}

// src/plugin/block-type-menu.ts
var FLYOUT_CLASS = "dge-block-type-flyout";
var FLYOUT_ITEM_CLASS = "dge-block-type-flyout-item";
var LIST_REORDER_ITEMS = {
  "move-up": { labelKey: "listMoveUp", icon: "arrow-up" },
  "move-down": { labelKey: "listMoveDown", icon: "arrow-down" },
  "move-top": { labelKey: "listMoveTop", icon: "arrow-up-to-line" },
  "move-bottom": { labelKey: "listMoveBottom", icon: "arrow-down-to-line" },
  "sort-asc": { labelKey: "listSortAsc", icon: "arrow-down-az" },
  "sort-desc": { labelKey: "listSortDesc", icon: "arrow-down-za" },
  reverse: { labelKey: "listReverse", icon: "arrow-up-down" }
};
var actionCommands = {
  "copy-link": (view, line) => async () => {
    const link = await copyBlockLink(view, line);
    if (!link) return false;
    new import_obsidian7.Notice(`${t().blockMenuCopyLinkSuccess}: ${link}`);
    return true;
  },
  copy: (view, line) => () => copyCurrentBlock(view, line),
  cut: (view, line) => () => cutCurrentBlock(view, line),
  delete: (view, line) => () => deleteCurrentBlock(view, line)
};
var menuBlockLine = 0;
var flyoutEl = null;
var flyoutTrigger = null;
var flyoutCloseTimer = null;
var rootMenu = null;
function openBlockTypeMenu(view, event, settings, lineNumber) {
  disposeFlyout();
  menuBlockLine = lineNumber != null ? lineNumber : view.state.doc.lineAt(view.state.selection.main.head).number;
  showRootMenu(view, event, settings);
}
function showRootMenu(view, event, settings) {
  const menu = new import_obsidian7.Menu();
  menu.setUseNativeMenu(false);
  rootMenu = menu;
  const line = menuBlockLine;
  menu.onHide(() => {
    window.requestAnimationFrame(() => {
      if (rootMenu === menu) rootMenu = null;
      disposeFlyout();
    });
  });
  addListReorderItems(menu, view, line);
  const groups = [];
  for (const entry of getBlockMenuEntries(settings)) {
    if ("options" in entry) {
      if (entry.options.length === 0) continue;
      groups.push(entry);
      menu.addItem((item) => {
        item.setTitle(createGroupTitle(entry.label)).setIcon(entry.icon).onClick(() => showGroupPage(view, entry, line, settings));
      });
    } else {
      addConversionItem(menu, view, entry, line, () => menu.hide());
    }
  }
  const i = t();
  const actionOrder = settings.blockMenuOrders.actions;
  const actionsToAdd = [];
  for (const actionId of actionOrder) {
    const def = BLOCK_MENU_ACTIONS[actionId];
    if (!def) throw new Error(`Dragger: unknown action item "${actionId}"`);
    if (!settings[def.settingKey]) continue;
    actionsToAdd.push({
      label: i[def.labelKey],
      icon: def.icon,
      run: actionCommands[actionId](view, line),
      failureNotice: i[def.failureKey],
      warning: def.warning
    });
  }
  if (actionsToAdd.length > 0) {
    menu.addSeparator();
    for (const action of actionsToAdd) {
      addActionItem(menu, action);
    }
  }
  const doc = showMenuAt(menu, view, event);
  if (import_obsidian7.Platform.isDesktop) {
    window.queueMicrotask(() => bindDesktopGroupHover(view, line, doc, groups));
  }
}
function addListReorderItems(menu, view, line) {
  const { doc } = view.state;
  if (line > doc.lines) return;
  const group = listGroupAt(doc, line, view.state.facet(import_state9.EditorState.tabSize));
  if (!group) return;
  const i = t();
  for (const action of LIST_REORDER_ACTIONS) {
    const { labelKey, icon } = LIST_REORDER_ITEMS[action];
    menu.addItem(
      (item) => item.setTitle(i[labelKey]).setIcon(icon).setDisabled(!canReorder(group, action)).onClick(() => {
        const result = view.state.doc === doc ? reorderList(view, line, action) : "failed";
        if (result === "failed") new import_obsidian7.Notice(t().listReorderFailed);
        if (result === "unchanged") new import_obsidian7.Notice(t().listReorderUnchanged);
      })
    );
  }
  menu.addSeparator();
}
function closeBlockTypeMenu() {
  disposeFlyout();
  rootMenu == null ? void 0 : rootMenu.hide();
}
function showGroupPage(view, group, line, settings) {
  disposeFlyout();
  const menu = new import_obsidian7.Menu();
  menu.setUseNativeMenu(false);
  menu.addItem(
    (item) => item.setTitle(t().blockMenuBack).setIcon("chevron-left").onClick(() => {
      showRootMenu(view, null, settings);
    })
  );
  for (const option of group.options) {
    addConversionItem(menu, view, option, line, () => menu.hide());
  }
  showMenuAt(menu, view, null);
}
function bindDesktopGroupHover(view, line, doc, groups) {
  var _a, _b, _c;
  const menus = Array.from(doc.querySelectorAll(".menu"));
  const menuEl = (_a = menus[menus.length - 1]) != null ? _a : null;
  if (!menuEl) return;
  for (const item of Array.from(menuEl.querySelectorAll(".menu-item"))) {
    if (item.dataset.dgeGroupHoverBound === "true") continue;
    const title = (_c = (_b = item.querySelector(".dge-block-type-submenu-title-label")) == null ? void 0 : _b.textContent) == null ? void 0 : _c.trim();
    const group = groups.find((candidate) => candidate.label === title);
    if (!group) continue;
    item.dataset.dgeGroupHoverBound = "true";
    item.addEventListener("pointerenter", () => {
      openFlyout(view, group, item, line);
    });
    item.addEventListener("pointerleave", (event) => {
      const related = event.relatedTarget;
      if (isNode(related) && (flyoutEl == null ? void 0 : flyoutEl.contains(related))) {
        cancelFlyoutClose();
        return;
      }
      scheduleFlyoutClose();
    });
  }
}
function openFlyout(view, group, trigger, line) {
  cancelFlyoutClose();
  if (flyoutEl && flyoutTrigger === trigger) return;
  disposeFlyout();
  const doc = trigger.doc;
  const panel = doc.win.createDiv();
  panel.className = `menu ${FLYOUT_CLASS}`;
  panel.setAttribute("role", "menu");
  for (const option of group.options) {
    panel.appendChild(createFlyoutItem(doc, view, option, line));
  }
  panel.addEventListener("pointerenter", () => {
    cancelFlyoutClose();
  });
  panel.addEventListener("pointerleave", (event) => {
    const related = event.relatedTarget;
    if (isNode(related) && (flyoutTrigger == null ? void 0 : flyoutTrigger.contains(related))) {
      cancelFlyoutClose();
      return;
    }
    scheduleFlyoutClose();
  });
  doc.body.appendChild(panel);
  positionFlyout(panel, trigger);
  flyoutEl = panel;
  flyoutTrigger = trigger;
}
function createFlyoutItem(doc, view, option, line) {
  const target = option.target;
  const row = doc.win.createDiv();
  row.className = `menu-item ${FLYOUT_ITEM_CLASS}`;
  row.setAttribute("role", "menuitem");
  row.tabIndex = 0;
  const icon = doc.win.createDiv();
  icon.className = "menu-item-icon";
  (0, import_obsidian7.setIcon)(icon, option.icon);
  const title = doc.win.createDiv();
  title.className = "menu-item-title";
  title.textContent = option.label;
  row.append(icon, title);
  const apply = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!convertCurrentBlockType(view, target, line)) {
      new import_obsidian7.Notice(t().blockMenuConversionFailed);
      return;
    }
    disposeFlyout();
    rootMenu == null ? void 0 : rootMenu.hide();
  };
  row.addEventListener("pointerdown", apply);
  row.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    apply(event);
  });
  return row;
}
function positionFlyout(panel, trigger) {
  const win = trigger.win;
  const rect = trigger.getBoundingClientRect();
  const width = panel.offsetWidth || 160;
  const height = panel.offsetHeight || 0;
  let x = rect.right + 4;
  let y = rect.top;
  if (x + width > win.innerWidth - 8) {
    x = Math.max(8, rect.left - width - 4);
  }
  if (y + height > win.innerHeight - 8) {
    y = Math.max(8, win.innerHeight - height - 8);
  }
  panel.setCssStyles({
    position: "fixed",
    left: `${x}px`,
    top: `${y}px`,
    zIndex: "10000"
  });
}
function scheduleFlyoutClose() {
  cancelFlyoutClose();
  flyoutCloseTimer = window.setTimeout(() => {
    disposeFlyout();
  }, 100);
}
function cancelFlyoutClose() {
  if (flyoutCloseTimer === null) return;
  window.clearTimeout(flyoutCloseTimer);
  flyoutCloseTimer = null;
}
function disposeFlyout() {
  cancelFlyoutClose();
  flyoutEl == null ? void 0 : flyoutEl.remove();
  flyoutEl = null;
  flyoutTrigger = null;
}
function addConversionItem(menu, view, option, line, afterApply) {
  const target = option.target;
  menu.addItem(
    (item) => item.setTitle(option.label).setIcon(option.icon).onClick(() => {
      if (!convertCurrentBlockType(view, target, line)) {
        new import_obsidian7.Notice(t().blockMenuConversionFailed);
        return;
      }
      afterApply();
    })
  );
}
function addActionItem(menu, action) {
  menu.addItem((item) => {
    item.setTitle(action.label).setIcon(action.icon).onClick(() => {
      void (async () => {
        const ok = await action.run();
        if (!ok) {
          new import_obsidian7.Notice(action.failureNotice);
          return;
        }
        menu.hide();
      })();
    });
    if (action.warning) item.setWarning(true);
  });
}
function createGroupTitle(labelText) {
  const fragment = activeWindow.createFragment();
  const title = activeWindow.createSpan();
  title.className = "dge-block-type-submenu-title";
  const label = activeWindow.createSpan();
  label.className = "dge-block-type-submenu-title-label";
  label.textContent = labelText;
  const chevron = activeWindow.createSpan();
  chevron.className = "dge-block-type-submenu-title-chevron";
  chevron.setAttribute("aria-hidden", "true");
  (0, import_obsidian7.setIcon)(chevron, "chevron-right");
  title.append(label, chevron);
  fragment.appendChild(title);
  return fragment;
}
function showMenuAt(menu, view, event) {
  const editorDoc = view.dom.ownerDocument;
  let x = null;
  let y = null;
  if (event && typeof event.clientX === "number" && typeof event.clientY === "number") {
    x = event.clientX;
    y = event.clientY;
  } else {
    const coords = view.coordsAtPos(view.state.selection.main.head);
    if (coords) {
      x = coords.left;
      y = coords.bottom;
    }
  }
  if (x === null || y === null) {
    const win = editorDoc.defaultView;
    if (!win) throw new Error("Dragger: editor document has no window");
    x = win.innerWidth / 2;
    y = win.innerHeight / 2;
  }
  const at = pointInTopDocument(editorDoc, x, y);
  menu.showAtPosition({ x: at.x, y: at.y }, at.doc);
  return at.doc;
}
function isNode(value) {
  return typeof value === "object" && value !== null && typeof value.nodeType === "number";
}

// src/plugin/mobile-toolbar-commands.ts
function registerMobileToolbarCommands(plugin) {
  plugin.addCommand({
    id: "open-current-block-type-menu",
    name: t().commandChangeBlockType,
    icon: "replace",
    mobileOnly: true,
    checkCallback: (checking) => {
      var _a;
      if (!import_obsidian8.Platform.isMobile) return false;
      const markdownView = (_a = plugin.app.workspace.getMostRecentLeaf()) == null ? void 0 : _a.view;
      if ((markdownView == null ? void 0 : markdownView.getViewType()) !== "markdown") return false;
      const view = getCodeMirrorView(markdownView);
      if (!view) return false;
      if (!checking) {
        openBlockTypeMenu(view, null, plugin.settings);
      }
      return true;
    }
  });
  plugin.addCommand({
    id: "toggle-mobile-drag-mode",
    name: t().commandToggleMobileDragMode,
    icon: "hand",
    mobileOnly: true,
    checkCallback: (checking) => {
      if (!import_obsidian8.Platform.isMobile) return false;
      if (!checking) {
        plugin.toggleMobileDragMode();
      }
      return true;
    }
  });
}

// src/plugin/main.ts
var DragNDropPlugin = class extends import_obsidian9.Plugin {
  constructor() {
    super(...arguments);
    // The editor extension hands it each document that hosts an editor.
    this.settingsPresenter = new SettingsPresenter();
    // Each live editor's handle geometry registers itself here.
    this.handleGeometryRefreshers = /* @__PURE__ */ new Set();
    this.editorExtensions = [];
    this.mobileDragModeActionByView = /* @__PURE__ */ new WeakMap();
    this.mobileDragModeActionEls = /* @__PURE__ */ new Set();
    this.mobileDragModeEnabled = false;
    // Suppress native caret/text selection while mobile drag mode is on.
    // Scroll/pan is NOT locked for the whole mode — only during active gesture
    // (see mobile gesture lock class driven by state_changed).
    this.onSelectStartWhileDragMode = (event) => {
      if (!this.mobileDragModeEnabled) return;
      event.preventDefault();
    };
    this.onSelectionChangeWhileDragMode = () => {
      if (!this.mobileDragModeEnabled) return;
      this.clearNativeSelection();
    };
  }
  async onload() {
    await this.loadSettings();
    this.editorExtensions[0] = dragHandleExtension(this);
    this.registerEditorExtension(this.editorExtensions);
    this.appliedGutterPosition = this.settings.handleGutterPosition;
    registerMobileToolbarCommands(this);
    this.app.workspace.onLayoutReady(() => this.registerMobileDragModeActions());
    this.registerEvent(this.app.workspace.on("layout-change", () => this.registerMobileDragModeActions()));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.registerMobileDragModeActions()));
    this.registerEvent(this.app.workspace.on("css-change", () => this.refreshHandleGeometry()));
    this.registerEvent(this.app.workspace.on("file-open", () => this.registerMobileDragModeActions()));
    this.addSettingTab(new DragNDropSettingTab(this.app, this));
  }
  onunload() {
    this.setMobileDragModeEnabled(false);
    closeBlockTypeMenu();
    this.settingsPresenter.clear();
    for (const actionEl of this.mobileDragModeActionEls) {
      actionEl.remove();
    }
    this.mobileDragModeActionEls.clear();
  }
  async loadSettings() {
    this.settings = migrateSettings(await this.loadData());
    setDisplayLanguage(this.settings.displayLanguage);
    await this.saveData(this.settings);
    this.applySettings();
  }
  /** Texts already on screen or registered with Obsidian are renewed in the new language. */
  async changeDisplayLanguage(language) {
    this.settings.displayLanguage = language;
    setDisplayLanguage(language);
    registerMobileToolbarCommands(this);
    this.syncMobileDragModeActionIcons();
    await this.saveSettings();
  }
  async saveSettings() {
    this.applySettings();
    await this.saveData(this.settings);
  }
  applySettings() {
    if (!this.settings.enableMobileTextLongPressDrag && this.mobileDragModeEnabled) {
      this.setMobileDragModeEnabled(false);
      return;
    }
    this.settingsPresenter.update(
      settingsPresentation(this.settings, {
        isMobile: import_obsidian9.Platform.isMobile,
        mobileDragModeEnabled: this.mobileDragModeEnabled
      })
    );
    if (this.appliedGutterPosition !== void 0 && this.appliedGutterPosition !== this.settings.handleGutterPosition) {
      this.editorExtensions[0] = dragHandleExtension(this);
      this.app.workspace.updateOptions();
      this.appliedGutterPosition = this.settings.handleGutterPosition;
    }
    this.refreshHandleGeometry();
    this.syncMobileDragModeActionVisibility();
  }
  refreshHandleGeometry() {
    for (const refresh of this.handleGeometryRefreshers) refresh();
  }
  // Called when a drop commits. Drives mobile-mode auto-disable.
  notifyDragDrop() {
    if (!import_obsidian9.Platform.isMobile) return;
    if (this.settings.disableMobileDragModeAfterDrop === false) return;
    this.setMobileDragModeEnabled(false);
  }
  notifyPartialDrop() {
    new import_obsidian9.Notice(t().partialNoteDrop);
  }
  openBlockMenu(view, event, lineNumber) {
    openBlockTypeMenu(view, event, this.settings, lineNumber);
  }
  isMobileDragModeEnabled() {
    return this.mobileDragModeEnabled;
  }
  isMobilePlatform() {
    return import_obsidian9.Platform.isMobile;
  }
  toggleMobileDragMode() {
    if (!this.settings.enableMobileTextLongPressDrag) {
      this.setMobileDragModeEnabled(false);
      return false;
    }
    this.setMobileDragModeEnabled(!this.mobileDragModeEnabled);
    return this.mobileDragModeEnabled;
  }
  setMobileDragModeEnabled(enabled) {
    if (this.mobileDragModeEnabled === enabled) return;
    this.mobileDragModeEnabled = enabled;
    if (enabled) {
      this.dismissActiveMobileInput();
      this.installMobileSelectionLock();
    } else {
      this.removeMobileSelectionLock();
    }
    this.applySettings();
    this.syncMobileDragModeActionIcons();
  }
  installMobileSelectionLock() {
    if (!import_obsidian9.Platform.isMobile) return;
    activeDocument.addEventListener("selectstart", this.onSelectStartWhileDragMode, true);
    activeDocument.addEventListener("selectionchange", this.onSelectionChangeWhileDragMode, true);
    this.clearNativeSelection();
  }
  removeMobileSelectionLock() {
    activeDocument.removeEventListener("selectstart", this.onSelectStartWhileDragMode, true);
    activeDocument.removeEventListener("selectionchange", this.onSelectionChangeWhileDragMode, true);
  }
  clearNativeSelection() {
    var _a, _b, _c;
    try {
      const selection = (_c = (_a = activeWindow.getSelection) == null ? void 0 : _a.call(activeWindow)) != null ? _c : (_b = window.getSelection) == null ? void 0 : _b.call(window);
      if (selection && selection.rangeCount > 0) selection.removeAllRanges();
    } catch (e) {
    }
  }
  dismissActiveMobileInput() {
    if (!import_obsidian9.Platform.isMobile) return;
    const win = activeWindow;
    const active = activeDocument.activeElement;
    if (!(active instanceof win.HTMLElement)) return;
    const shouldBlur = active.instanceOf(win.HTMLInputElement) || active.instanceOf(win.HTMLTextAreaElement) || active.isContentEditable || !!active.closest(".cm-content");
    if (!shouldBlur) return;
    active.blur();
    this.clearNativeSelection();
  }
  registerMobileDragModeActions() {
    if (!import_obsidian9.Platform.isMobile) return;
    if (!this.isMobileDragModeToggleEnabled()) {
      this.removeMobileDragModeActions();
      return;
    }
    for (const leaf of this.app.workspace.getLeavesOfType("markdown")) {
      const view = leaf.view;
      if (!(view instanceof import_obsidian9.MarkdownView)) continue;
      const existingActionEl = this.mobileDragModeActionByView.get(view);
      if (existingActionEl == null ? void 0 : existingActionEl.isConnected) continue;
      if (existingActionEl) {
        this.mobileDragModeActionEls.delete(existingActionEl);
      }
      const actionEl = view.addAction(
        this.getMobileDragModeActionIcon(),
        this.getMobileDragModeActionTitle(),
        (event) => {
          event.preventDefault();
          event.stopPropagation();
          this.toggleMobileDragMode();
        }
      );
      this.mobileDragModeActionByView.set(view, actionEl);
      this.mobileDragModeActionEls.add(actionEl);
      this.syncMobileDragModeActionEl(actionEl);
    }
  }
  syncMobileDragModeActionVisibility() {
    if (!import_obsidian9.Platform.isMobile) return;
    if (!this.isMobileDragModeToggleEnabled()) {
      this.removeMobileDragModeActions();
      return;
    }
    this.registerMobileDragModeActions();
  }
  removeMobileDragModeActions() {
    for (const actionEl of Array.from(this.mobileDragModeActionEls)) {
      actionEl.remove();
    }
    this.mobileDragModeActionEls.clear();
    this.mobileDragModeActionByView = /* @__PURE__ */ new WeakMap();
  }
  syncMobileDragModeActionIcons() {
    for (const actionEl of Array.from(this.mobileDragModeActionEls)) {
      if (!actionEl.isConnected) {
        this.mobileDragModeActionEls.delete(actionEl);
        continue;
      }
      this.syncMobileDragModeActionEl(actionEl);
    }
  }
  syncMobileDragModeActionEl(actionEl) {
    const title = this.getMobileDragModeActionTitle();
    (0, import_obsidian9.setIcon)(actionEl, this.getMobileDragModeActionIcon());
    actionEl.setAttribute("aria-label", title);
    actionEl.setAttribute("aria-pressed", String(this.mobileDragModeEnabled));
    actionEl.setAttribute("title", title);
  }
  getMobileDragModeActionIcon() {
    return this.mobileDragModeEnabled ? "check" : "hand";
  }
  getMobileDragModeActionTitle() {
    return this.mobileDragModeEnabled ? t().mobileDragModeOn : t().mobileDragModeOff;
  }
  isMobileDragModeToggleEnabled() {
    return this.settings.enableMobileTextLongPressDrag && this.settings.mobileDragModeToggleEnabled;
  }
};
