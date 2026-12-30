// What is being typed that opens a list: `@` a mention, `/` a command, or a
// character of the caller's. Worked out from the text and the caret alone, so
// paste, undo, a moved caret and an input method all give the same answer.

import type { EditorTrigger } from './types';

export type TriggerKind = 'mention' | 'command' | 'custom';

/** A list being asked for: `start` is the offset of its character. */
export interface Trigger {
  kind: TriggerKind;
  start: number;
  query: string;
  /** The character of a list of the caller's. */
  character?: string;
}

/** The longest query: past it the character is plain text. */
const QUERY_MAX = 40;

/** How far the end of a label is looked for. */
const LABEL_MAX = 400;

/** What may stand right before the character. */
const before = /^[\s([{"'“‘\uFFFC]?$/;

/** A name may hold a space or two, but no brackets and no second `@`. */
const mentionEnds = /[\n\r@[\]()\uFFFC]/;

const commandQuery = /^(?:[\p{L}\p{N}]{1,20}(?: [\p{L}\p{N}]{0,20})?)?$/u;

/** A list of the caller's takes one word, or a few with single spaces. */
function customValid(query: string, { character, minQuery = 0, allowSpaces }: CustomTrigger) {
  // `##` is a heading, not the start of a search.
  if (query.length < minQuery || query.includes(character)) return false;
  return allowSpaces ? !/^\s|\s{2}/.test(query) : !/\s/.test(query);
}

/**
 * In the address of a link, `[x](#part`, or in a label that starts with the
 * character, `[#12](…)`, as a picked row may have left it: a new link would nest.
 */
function inLink(text: string, index: number, caret: number) {
  if (text.slice(0, index).endsWith('](')) return true;
  return (
    text[index - 1] === '[' && /^(?:\\.|[^[\]\\\n])*\]\(/.test(text.slice(caret, caret + LABEL_MAX))
  );
}

/** A line that opens or closes a fenced block. */
const fenceLine = /^ {0,3}(?:```|~~~)/gm;

/** After an odd number of fence lines, or of backticks on its line. */
export function inCode(text: string, offset: number): boolean {
  if ((text.slice(0, offset).match(fenceLine)?.length ?? 0) % 2 === 1) return true;
  let ticks = 0;
  for (let i = text.lastIndexOf('\n', offset - 1) + 1; i < offset; i++) {
    if (text[i] === '`') ticks++;
  }
  return ticks % 2 === 1;
}

function mentionValid(text: string, caret: number, query: string) {
  // "@ noon" is not a mention, and neither is an `@` two words back.
  if (/^\s/.test(query) || /\s{2}/.test(query)) return false;
  // Inside the label of a mention that is there: a new link would nest in it.
  return !/^(?:\\.|[^[\]\\\n])*\]\(mention:/.test(text.slice(caret, caret + LABEL_MAX));
}

type CustomTrigger = Pick<EditorTrigger, 'character' | 'minQuery' | 'allowSpaces'>;

/** Which lists there are to open. */
export interface TriggerKinds {
  mention: boolean;
  command: boolean;
  custom?: readonly CustomTrigger[] | undefined;
}

/** The list the caret is in, or `null`. The nearest character wins. */
export function triggerAt(text: string, caret: number, kinds: TriggerKinds): Trigger | null {
  const lowest = Math.max(0, caret - QUERY_MAX - 1);
  for (let index = caret - 1; index >= lowest; index--) {
    const char = text[index]!;
    if (char === '\n' || char === '\r') return null;
    let kind: TriggerKind | undefined =
      char === '@' && kinds.mention
        ? 'mention'
        : char === '/' && kinds.command
          ? 'command'
          : undefined;
    const custom = kind ? undefined : kinds.custom?.find((other) => other.character === char);
    if (custom) kind = 'custom';
    // `ada@acme.dev` is an address and `and/or` is prose.
    if (!kind || !before.test(index === 0 ? '' : text[index - 1]!)) {
      if (mentionEnds.test(char)) return null;
      continue;
    }
    const query = text.slice(index + 1, caret);
    const valid =
      kind === 'mention'
        ? mentionValid(text, caret, query)
        : custom
          ? customValid(query, custom) && !inLink(text, index, caret)
          : commandQuery.test(query);
    if (!valid || inCode(text, index)) return null;
    return { kind, start: index, query, ...(custom ? { character: char } : {}) };
  }
  return null;
}
