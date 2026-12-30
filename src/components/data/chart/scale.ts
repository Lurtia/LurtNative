const numbers = new Intl.NumberFormat('en-US');

/** "12,480". One locale, so that every device writes the same. */
export const formatNumber = (value: number) => numbers.format(value);

export const isValue = (value: unknown): value is number => Number.isFinite(value);

/** Rounds off what binary fractions leave behind: 0.30000000000000004. */
const tidy = (value: number) => Number(value.toPrecision(12));

const multipliers = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10];

/** The first round number at or above `rough`. */
function roundStep(rough: number, integer: boolean) {
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  for (const multiplier of multipliers) {
    const step = tidy(multiplier * magnitude);
    if (step >= tidy(rough) && (!integer || Number.isInteger(step))) return step;
  }
  return 10 * magnitude;
}

/**
 * A key of its own for each of these names: one that comes again, such as two
 * columns labelled "Mon", is numbered.
 */
export function uniqueKeys(names: readonly string[]) {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const times = seen.get(name) ?? 0;
    seen.set(name, times + 1);
    return times === 0 ? name : `${name}#${times + 1}`;
  });
}

export interface Axis {
  min: number;
  max: number;
  ticks: number[];
}

/**
 * Round ticks around the values, about four steps of them. Whole values get
 * whole ticks. With `zero` the axis starts at zero, as bars and areas must.
 */
export function axis(values: readonly number[], { zero = true } = {}): Axis {
  const finite = values.filter(isValue);
  let min = finite.length ? Math.min(...finite) : 0;
  let max = finite.length ? Math.max(...finite) : 0;
  if (zero) {
    min = Math.min(0, min);
    max = Math.max(0, max);
  }
  const integer = finite.every(Number.isInteger);
  if (min === max) {
    // Room around a single value, or above a column of zeroes.
    if (zero) max = min + 4;
    else [min, max] = [min - 2, max + 2];
  }
  const step = roundStep((max - min) / 4, integer);
  const from = Math.floor(tidy(min / step));
  const to = Math.ceil(tidy(max / step));
  const ticks = Array.from({ length: to - from + 1 }, (_, i) => tidy((from + i) * step));
  return { min: ticks[0]!, max: ticks.at(-1)!, ticks };
}

/** Where a value is along the axis, 0 to 1. */
export const along = (value: number, { min, max }: { min: number; max: number }) =>
  (value - min) / (max - min);

/** Room for the value labels, from the longest of them. */
export function gutterFor(scale: Axis, format: (value: number) => string) {
  const longest = Math.max(...scale.ticks.map((tick) => format(tick).length));
  return Math.max(40, longest * 7 + 12);
}
