// The text operations of the Markdown editor, without the view: each takes the
// text and the selection and returns one replacement.

import type { BlockFormat } from '../editor/commands';

export interface Selection {
  start: number;
  end: number;
}

/**
 * Replace `text.slice(start, end)` with `insert`, then select `selection`
 * (offsets in the new text).
 */
export interface Edit {
  start: number;
  end: number;
  insert: string;
  selection: Selection;
}

export const applyEdit = (text: string, edit: Edit) =>
  text.slice(0, edit.start) + edit.insert + text.slice(edit.end);

const caret = (at: number): Selection => ({ start: at, end: at });

/**
 * Wraps the selection in `marker`, or unwraps it when it is wrapped already,
 * inside the selection or just outside it. Spaces at its ends stay outside, as a
 * double click often selects the one after a word. With nothing selected the
 * caret is put between the two.
 */
export function toggleWrap(text: string, { start, end }: Selection, marker: string): Edit {
  const m = marker.length;
  const selected = text.slice(start, end);
  const lead = selected.length - selected.trimStart().length;
  const trail = selected.length - selected.trimEnd().length;
  const from = selected.trim() ? start + lead : start;
  const to = selected.trim() ? end - trail : end;
  const inner = text.slice(from, to);

  if (inner.length >= 2 * m && inner.startsWith(marker) && inner.endsWith(marker)) {
    const bare = inner.slice(m, -m);
    const selection = { start: from, end: from + bare.length };
    return { start: from, end: to, insert: bare, selection };
  }
  if (from >= m && text.slice(from - m, from) === marker && text.slice(to, to + m) === marker) {
    const selection = { start: from - m, end: to - m };
    return { start: from - m, end: to + m, insert: inner, selection };
  }
  const selection = { start: from + m, end: to + m };
  return { start: from, end: to, insert: `${marker}${inner}${marker}`, selection };
}

/** A list item or quote: indent, marker and a task box. */
const itemPattern = /^([ \t]*)(?:([-*+])|(\d{1,9})([.)])|(>))([ \t]+)(\[[ xX]\][ \t]+)?/;

function parseItem(line: string) {
  const match = itemPattern.exec(line);
  if (!match) return null;
  const [whole, indent = '', bullet, number, delimiter, quote, space = ' ', task] = match;
  const box = task ? '[ ] ' : '';
  const next = quote
    ? `>${space}`
    : bullet
      ? `${bullet}${space}${box}`
      : `${Number(number) + 1}${delimiter}${space}${box}`;
  return { indent, next, width: whole.length, box: task?.length ?? 0 };
}

const lineStart = (text: string, index: number) =>
  index === 0 ? 0 : text.lastIndexOf('\n', index - 1) + 1;

function lineEnd(text: string, index: number) {
  const end = text.indexOf('\n', index);
  return end === -1 ? text.length : end;
}

/**
 * Enter in a list item or quote continues it, with the next number or an empty
 * task box; on an item with nothing after its marker it ends the list instead.
 * `null` when Enter should just break the line.
 */
export function continueList(text: string, { start, end }: Selection): Edit | null {
  const from = lineStart(text, start);
  const line = text.slice(from, lineEnd(text, start));
  const item = parseItem(line);
  if (!item || start - from < item.width) return null;

  if (line.slice(item.width).trim() === '' && end === start) {
    // A blank line, so what follows does not continue the last item.
    return { start: from, end: from + line.length, insert: '\n', selection: caret(from + 1) };
  }
  const insert = `\n${item.indent}${item.next}`;
  return { start, end, insert, selection: caret(start + insert.length) };
}

/** Under the text of the list item above, so the line nests; 2 spaces elsewhere. */
function indentWidth(lines: readonly string[], index: number) {
  const current = /^[ \t]*/.exec(lines[index]!)![0].length;
  for (let i = index - 1; i >= 0; i--) {
    const above = lines[i]!;
    if (above.trim() === '') continue;
    const item = parseItem(above);
    if (!item) break;
    const column = item.width - item.box;
    if (column > current) return column - current;
    if (item.indent.length <= current) break;
  }
  return 2;
}

/** Indents or outdents every line the selection touches. */
export function indentLines(
  text: string,
  { start, end }: Selection,
  direction: 1 | -1,
): Edit | null {
  const { from, to } = linesOf(text, { start, end });
  const lines = text.slice(from, to).split('\n');
  // Some lines above give the list item a new indent nests under.
  const above = text.slice(0, from).split('\n').slice(0, -1).slice(-50);
  const context = [...above, ...lines];

  const changes = lines.map((line, index) => {
    const leading = /^[ \t]*/.exec(line)![0];
    if (direction === 1) {
      if (line === '' && lines.length > 1) return { added: 0, removed: 0 };
      return { added: indentWidth(context, above.length + index), removed: 0 };
    }
    if (leading.startsWith('\t')) return { added: 0, removed: 1 };
    const level = /^\s*\d/.test(line) ? 3 : 2;
    return { added: 0, removed: Math.min(level, leading.length) };
  });
  const changed = lines.map((line, index) => {
    const { added, removed } = changes[index]!;
    return ' '.repeat(added) + line.slice(removed);
  });
  const insert = changed.join('\n');
  if (insert === text.slice(from, to)) return null;

  /** An offset in the old text, moved with its line. */
  const map = (offset: number) => {
    let before = from;
    let after = from;
    for (let i = 0; i < lines.length; i++) {
      const old = lines[i]!;
      const { added, removed } = changes[i]!;
      if (offset <= before + old.length || i === lines.length - 1) {
        return after + added + Math.max(0, offset - before - removed);
      }
      before += old.length + 1;
      after += changed[i]!.length + 1;
    }
    return offset;
  };
  const first = map(start);
  return {
    start: from,
    end: to,
    insert,
    selection: { start: first, end: Math.max(first, map(end)) },
  };
}

/** Escapes the characters of `special` that are not escaped yet. */
function escapeText(text: string) {
  const escaped = text.replace(/(?<!\\)(\\*)([[\]])/g, (all, slashes: string, char: string) =>
    slashes.length % 2 === 1 ? all : `${slashes}\\${char}`,
  );
  // A backslash at the end would escape the `]` that follows.
  return /(?<!\\)(?:\\\\)*\\$/.test(escaped) ? `${escaped}\\` : escaped;
}

const address = /^(https?:\/\/|mailto:)\S+$/i;

/** An address pasted over selected text makes it a link; `null` otherwise. */
export function linkOnPaste(text: string, { start, end }: Selection, pasted: string): Edit | null {
  const url = pasted.trim();
  const selected = text.slice(start, end);
  if (start === end || !address.test(url) || selected.includes('\n')) return null;
  if (address.test(selected.trim())) return null;
  // It is literal text: a backslash or a parenthesis in it must stay itself.
  const insert = `[${escapeText(selected)}](${url.replace(/[\\()\]]/g, '\\$&')})`;
  return { start, end, insert, selection: caret(start + insert.length) };
}

/** `[selection](url)` with `url` selected, for the address to be typed over it. */
export function insertLink(text: string, { start, end }: Selection): Edit {
  const label = escapeText(text.slice(start, end));
  const insert = `[${label}](url)`;
  const at = start + label.length + 3;
  return { start, end, insert, selection: { start: at, end: at + 3 } };
}

/**
 * Where an offset of `before` lands in `after`, when the text was replaced from
 * outside: what is after the change moves with its text.
 */
export function mapOffset(before: string, after: string, offset: number) {
  const limit = Math.min(before.length, after.length);
  let prefix = 0;
  while (prefix < limit && before[prefix] === after[prefix]) prefix++;
  let suffix = 0;
  while (
    suffix < limit - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  ) {
    suffix++;
  }
  if (offset <= prefix) return offset;
  if (offset >= before.length - suffix) return offset + after.length - before.length;
  return after.length - suffix;
}

type LineFormat = Exclude<BlockFormat, 'codeBlock' | 'divider' | 'table'>;

/** The quote a line is in, which a heading or list mark goes inside of. */
const quotes = /^(?:[ \t]{0,3}>[ \t]?)*/;

/** The mark a line starts with, after its quote. */
const blockMark = /^([ \t]*)(?:#{1,6}[ \t]+|(?:[-*+]|\d{1,9}[.)])[ \t]+(?:\[[ xX]\][ \t]+)?)?/;

const markOf: Record<LineFormat, (index: number) => string> = {
  heading1: () => '# ',
  heading2: () => '## ',
  heading3: () => '### ',
  bullet: () => '- ',
  numbered: (index) => `${index + 1}. `,
  task: () => '- [ ] ',
  quote: () => '> ',
};

const isFormat: Record<LineFormat, RegExp> = {
  heading1: /^[ \t]*# /,
  heading2: /^[ \t]*## /,
  heading3: /^[ \t]*### /,
  bullet: /^[ \t]*[-*+] (?!\[[ xX]\] )/,
  numbered: /^[ \t]*\d{1,9}[.)] (?!\[[ xX]\] )/,
  task: /^[ \t]*(?:[-*+]|\d{1,9}[.)]) \[[ xX]\] /,
  quote: /^[ \t]*> ?/,
};

/** The whole lines the selection touches. */
function linesOf(text: string, { start, end }: Selection) {
  const from = lineStart(text, start);
  // A selection ending at the start of a line does not take that line along.
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end;
  return { from, to: lineEnd(text, last) };
}

/**
 * Makes every line of the selection a heading, list item or quote, or takes the
 * mark away when they all have it.
 */
export function toggleLines(text: string, selection: Selection, format: LineFormat): Edit {
  const { from, to } = linesOf(text, selection);
  const lines = text.slice(from, to).split('\n');
  const quoteOf = (line: string) => (format === 'quote' ? '' : quotes.exec(line)![0]);
  const unquoted = (line: string) => line.slice(quoteOf(line).length);
  const filled = lines.filter((line) => unquoted(line).trim() !== '');
  const remove = filled.length > 0 && filled.every((line) => isFormat[format].test(unquoted(line)));
  let index = 0;
  const changed = lines.map((line) => {
    // Empty lines between items stay empty.
    if (unquoted(line).trim() === '' && lines.length > 1) return line;
    if (format === 'quote') return remove ? line.replace(isFormat.quote, '') : `> ${line}`;
    const rest = unquoted(line);
    const [mark = '', indent = ''] = blockMark.exec(rest) ?? [];
    const next = remove ? '' : markOf[format](index++);
    return `${quoteOf(line)}${indent}${next}${rest.slice(mark.length)}`;
  });
  const insert = changed.join('\n');
  const last = from + insert.length;
  // A caret stays with its text; a selection becomes the lines.
  const at = Math.min(Math.max(from, selection.start + insert.length - (to - from)), last);
  return {
    start: from,
    end: to,
    insert,
    selection: selection.start === selection.end ? caret(at) : { start: from, end: last },
  };
}

const blocks = {
  codeBlock: { text: '```\n\n```', select: [4, 4] },
  divider: { text: '---\n', select: [4, 4] },
  table: { text: '| Column | Column |\n| --- | --- |\n|  |  |', select: [2, 8] },
} as const;

/**
 * Puts a block on lines of its own where the selection is, with a blank line
 * before it. A code block takes the selected lines in.
 */
function insertBlock(text: string, selection: Selection, kind: keyof typeof blocks): Edit {
  const wraps = kind === 'codeBlock' && selection.start !== selection.end;
  const { from, to } = linesOf(text, wraps ? selection : caret(selection.start));
  const line = text.slice(from, to);
  let body: string = blocks[kind].text;
  let [start, end]: readonly number[] = blocks[kind].select;
  if (wraps) {
    // Longer than any fence in the text, which would end the block early.
    const fences = Array.from(line.matchAll(/^[ \t]*(`{3,})/gm), (found) => found[1]!.length);
    const fence = '`'.repeat(Math.max(2, ...fences) + 1);
    body = `${fence}\n${line}\n${fence}`;
    // The lines stay selected inside their new fence.
    [start, end] = [fence.length + 1, fence.length + 1 + line.length];
  }
  const kept = wraps ? '' : line.trimEnd();
  const above = kept === '' ? text.slice(0, from) : `${text.slice(0, from)}${kept}\n`;
  const gap = above === '' || above.endsWith('\n\n') ? '' : '\n';
  const lead = kept === '' ? gap : `${kept}\n${gap}`;
  // A line right after a table would become a row of it.
  const tail = /^\n[^\n]/.test(text.slice(to, to + 2)) ? '\n' : '';
  start! += from + lead.length;
  end! += from + lead.length;
  return {
    start: from,
    end: to,
    insert: `${lead}${body}${tail}`,
    selection: { start: start!, end: end! },
  };
}

/** The edit that gives the selection a block format. */
export function formatBlock(text: string, selection: Selection, format: BlockFormat): Edit {
  if (format === 'codeBlock' || format === 'divider' || format === 'table') {
    return insertBlock(text, selection, format);
  }
  return toggleLines(text, selection, format);
}

/**
 * The `/query` from `from` to the caret `to` goes and `edit`, made on the text
 * without it, takes its place, as one replacement.
 */
export function replaceQuery(
  text: string,
  from: number,
  to: number,
  edit: (without: string, at: Selection) => Edit,
): Edit {
  const without = text.slice(0, from) + text.slice(to);
  const made = edit(without, caret(from));
  // It may start before the query, on a line that now ends where the query was.
  return { ...made, end: made.end + (to - from) };
}

/** Puts `markdown` in a paragraph of its own at `at`, the caret after it. */
export function insertParagraph(text: string, at: number, markdown: string): Edit {
  const before = text.slice(0, at);
  const after = text.slice(at);
  const lead =
    before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const tail =
    after === '' ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const insert = `${lead}${markdown}${tail}`;
  return { start: at, end: at, insert, selection: caret(at + insert.length) };
}

/** `insert` in place of the selection, the caret after it. */
export const insertText = ({ start, end }: Selection, insert: string): Edit => ({
  start,
  end,
  insert,
  selection: caret(start + insert.length),
});
