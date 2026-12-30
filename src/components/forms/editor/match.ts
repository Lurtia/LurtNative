import type { EditorMention } from './types';

/** Lower case without accents, so `zol` finds `Żółć`. */
const fold = (text: string) =>
  text
    .normalize('NFD')
    // The combining marks that the decomposition leaves behind.
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('ł', 'l');

/**
 * The mentions a query finds, best first: whose name starts with it, then a word
 * of the name, then the name anywhere, then the description.
 */
export function matchMentions(mentions: readonly EditorMention[], query: string) {
  const needle = fold(query.trim());
  if (!needle) return [...mentions];
  const ranked: { mention: EditorMention; rank: number }[] = [];
  for (const mention of mentions) {
    const name = fold(mention.label);
    if (name.startsWith(needle)) ranked.push({ mention, rank: 1 });
    else if (name.split(/\s+/).some((word) => word.startsWith(needle))) {
      ranked.push({ mention, rank: 2 });
    } else if (name.includes(needle)) ranked.push({ mention, rank: 3 });
    else if (mention.description && fold(mention.description).includes(needle)) {
      ranked.push({ mention, rank: 4 });
    }
  }
  // The sort is stable: within a rank the given order stays.
  return ranked.sort((a, b) => a.rank - b.rank).map((entry) => entry.mention);
}

/** Every word of the query starts a word of the label or the keywords. */
export function matchCommands<T extends { label: string; keywords?: string }>(
  commands: readonly T[],
  query: string,
): T[] {
  const wanted = fold(query).split(' ').filter(Boolean);
  return commands.filter((command) => {
    const have = fold(`${command.label} ${command.keywords ?? ''}`).split(' ');
    return wanted.every((word) => have.some((other) => other.startsWith(word)));
  });
}
