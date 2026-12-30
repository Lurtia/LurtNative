import type { Emoji } from './emojis';

// Hermes has no `Intl.Segmenter`, so what counts as one emoji is spelled out: a
// flag, a keycap, or pictures with their variants joined into one.
const picture =
  '[\\u00a9\\u00ae\\u203c\\u2049\\u2122\\u2139\\u2194-\\u21aa\\u231a-\\u23ff\\u24c2\\u25aa-\\u27bf\\u2934\\u2935\\u2b05-\\u2b55\\u3030\\u303d\\u3297\\u3299\\u{1f000}-\\u{1faff}]';
const joined = `${picture}(?:\\ufe0f|[\\u{1f3fb}-\\u{1f3ff}])*[\\u{e0020}-\\u{e007f}]*`;
const flag = '[\\u{1f1e6}-\\u{1f1ff}]{2}';
const keycap = '[0-9#*]\\ufe0f?\\u20e3';
const emoji = new RegExp(`^(?:${flag}|${keycap}|${joined}(?:\\u200d${joined})*)$`, 'u');

/** Whether the text is one emoji: a picture, a flag or a keycap, however it is put together. */
export function isEmoji(text: string): boolean {
  return emoji.test(text);
}

const wordsOf = (text: string) =>
  text
    .toLocaleLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean);

/**
 * The emoji each word of the query finds, by the start of a word of their name
 * or keywords. An emoji typed or pasted in finds itself, offered or not.
 */
export function search(emojis: readonly Emoji[], query: string): readonly Emoji[] {
  const text = query.trim();
  if (!text) return emojis;
  if (isEmoji(text)) {
    return [emojis.find((entry) => entry.emoji === text) ?? { emoji: text, name: text }];
  }
  const asked = wordsOf(text);
  return emojis.filter(({ name, keywords = [] }) => {
    const known = [...wordsOf(name), ...keywords.flatMap(wordsOf)];
    return asked.every((word) => known.some((other) => other.startsWith(word)));
  });
}
