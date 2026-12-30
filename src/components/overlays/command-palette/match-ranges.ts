/** A part of a text, from `start` up to but not including `end`. */
export type CommandPaletteMatch = readonly [start: number, end: number];

// As the search compares: whatever the case and accents. The Polish l with a
// stroke has no decomposed form, so it is replaced by hand.
const fold = (char: string) =>
  char
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/gi, 'l')
    .toLowerCase();

/** Where `query` is in `text`, by the same measure the built-in filter keeps a command. */
export function matchRanges(text: string, query: string): CommandPaletteMatch[] {
  const wanted = fold(query);
  if (!wanted) return [];
  // The folded text, and for each of its characters the one it came from.
  let folded = '';
  const from: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const part = fold(text[index]!);
    folded += part;
    for (let step = 0; step < part.length; step += 1) from.push(index);
  }
  const ranges: CommandPaletteMatch[] = [];
  for (
    let at = folded.indexOf(wanted);
    at !== -1;
    at = folded.indexOf(wanted, at + wanted.length)
  ) {
    ranges.push([from[at]!, from[at + wanted.length - 1]! + 1]);
  }
  return ranges;
}
