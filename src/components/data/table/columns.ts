import type { ViewStyle } from 'react-native';

/** Splits on spaces that are not inside parentheses. */
function tracks(columns: string) {
  return columns.trim().match(/(?:[^\s()]+(?:\([^()]*\))?)+/g) ?? [];
}

function size(track: string): ViewStyle {
  const minmax = /^minmax\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/.exec(track);
  if (minmax) {
    const min = parseFloat(minmax[1]!) || 0;
    return { ...size(minmax[2]!), minWidth: min };
  }
  const value = parseFloat(track);
  if (track.endsWith('px')) return { width: value, flexGrow: 0, flexShrink: 0 };
  if (track.endsWith('fr')) return { flexGrow: value, flexShrink: 1, flexBasis: 0, minWidth: 0 };
  if (track.endsWith('%')) return { width: `${value}%` };
  return { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 };
}

/**
 * The styles of the cells of a row, from CSS `grid-template-columns`: lengths in
 * `px`, fractions in `fr`, `%` and `minmax()`.
 */
export function columnStyles(columns: string | undefined): ViewStyle[] {
  return columns === undefined ? [] : tracks(columns).map(size);
}

export const equalColumn: ViewStyle = { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 };
