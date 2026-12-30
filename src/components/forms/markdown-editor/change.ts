// A native input reports only the text it now holds. This reads back what was
// typed into it, for what a browser learns from a key or a paste.

import { applyEdit, continueList, linkOnPaste, type Edit, type Selection } from './editing';

export interface Change {
  /** Where the replaced text started. */
  start: number;
  /** Where it ended, in the text before. */
  end: number;
  insert: string;
}

/** The one replacement that turns `before` into `after`, near the selection. */
export function changeOf(before: string, after: string, { start, end }: Selection): Change {
  // What the selection says, if it fits: of two newlines it tells which is new.
  const tail = before.length - end;
  if (
    after.length >= start + tail &&
    after.startsWith(before.slice(0, start)) &&
    after.endsWith(before.slice(end))
  ) {
    return { start, end, insert: after.slice(start, after.length - tail) };
  }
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
  return {
    start: prefix,
    end: before.length - suffix,
    insert: after.slice(prefix, after.length - suffix),
  };
}

/**
 * What to make of a change instead of taking it as it is: a return in a list
 * goes on with the list, and an address pasted over selected text links it.
 */
export function rewrite(before: string, change: Change): Edit | null {
  const { start, end, insert } = change;
  if (insert === '\n') return continueList(before, { start, end });
  // A paste, not typing: more than one character at once.
  if (insert.length > 1) return linkOnPaste(before, { start, end }, insert);
  return null;
}

/** The text and the caret a change leaves when it is taken as it is. */
export function taken(before: string, { start, end, insert }: Change) {
  const caret = start + insert.length;
  const edit: Edit = { start, end, insert, selection: { start: caret, end: caret } };
  return { text: applyEdit(before, edit), selection: edit.selection };
}
