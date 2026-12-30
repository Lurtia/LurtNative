/** How many places after the point a number is written with. */
function places(value: number) {
  const [, fraction = '', exponent = '0'] = /(?:\.(\d*))?(?:e-(\d+))?$/.exec(String(value)) ?? [];
  return fraction.length + Number(exponent);
}

export interface Range {
  min?: number | undefined;
  max?: number | undefined;
}

export const clamp = (value: number, { min, max }: Range) =>
  Math.min(Math.max(value, min ?? -Infinity), max ?? Infinity);

/**
 * One step up or down from a value. With `snap` it lands on a multiple of the
 * step, counted from `min`. An empty field starts from zero.
 */
export function stepped(
  value: number | null,
  direction: 1 | -1,
  { step, snap, ...range }: Range & { step: number; snap: boolean },
) {
  if (value === null) return clamp(0, range);
  const base = range.min ?? 0;
  let next = value + direction * step;
  if (snap) {
    const steps = (value - base) / step;
    const nearest = direction > 0 ? Math.floor(steps + 1e-9) + 1 : Math.ceil(steps - 1e-9) - 1;
    next = base + nearest * step;
  }
  // Without this 0.1 + 0.2 shows as 0.30000000000000004.
  const digits = Math.min(Math.max(places(step), places(base), places(value)), 20);
  return clamp(Number(next.toFixed(digits)), range);
}

export function formatNumber(
  value: number | null,
  locale: string | undefined,
  format: Intl.NumberFormatOptions | undefined,
) {
  if (value === null) return '';
  return new Intl.NumberFormat(locale, format).format(value);
}

/** What was typed as a number, in the marks of the locale; `null` when it is none. */
export function parseNumber(
  text: string,
  locale: string | undefined,
  format: Intl.NumberFormatOptions | undefined,
) {
  const decimal = new Intl.NumberFormat(locale).format(1.1).charAt(1) || '.';
  const plain = text
    .replace(/[\u2212\u2012\u2013]/g, '-')
    .split(decimal)
    .map((part) => part.replace(/[^\d-]/g, ''))
    .join('.');
  if (!/\d/.test(plain)) return null;
  const negative = plain.startsWith('-') || /^\s*\(.*\)\s*$/.test(text);
  const number = Number(plain.replace(/-/g, ''));
  if (Number.isNaN(number)) return null;
  const signed = negative ? -number : number;
  return format?.style === 'percent' ? signed / 100 : signed;
}
