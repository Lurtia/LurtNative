/** How many places after the point a number is written with. */
const places = (value: number) => String(value).split('.')[1]?.length ?? 0;

export interface Scale {
  min: number;
  max: number;
  step: number;
}

/** The value a slider can hold that is nearest to this one. */
export function snap(value: number, { min, max, step }: Scale) {
  const stepped = min + Math.round((value - min) / step) * step;
  const digits = Math.max(places(step), places(min));
  return Math.min(max, Math.max(min, Number(stepped.toFixed(digits))));
}

/** Where on the track a value is, from 0 to 1. */
export const fraction = (value: number, { min, max }: Scale) =>
  max === min ? 0 : Math.min(1, Math.max(0, (value - min) / (max - min)));

/** The thumb a press at a value belongs to: the nearer one. */
export function nearest(values: number[], value: number) {
  const [first, second] = values;
  if (second === undefined) return 0;
  // Thumbs on one spot part in the direction of the press.
  if (first === second) return value > second ? 1 : 0;
  return Math.abs(value - first!) <= Math.abs(value - second) ? 0 : 1;
}

/** The values after one thumb moves; thumbs do not pass each other. */
export function moved(values: number[], thumb: number, value: number) {
  const next = [...values];
  const low = thumb > 0 ? values[thumb - 1]! : -Infinity;
  const high = values[thumb + 1] ?? Infinity;
  next[thumb] = Math.min(high, Math.max(low, value));
  return next;
}
