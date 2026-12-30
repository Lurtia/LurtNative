export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger';

export const toneColors = {
  accent: 'accent',
  success: 'progress-success',
  warning: 'progress-warning',
  danger: 'progress-danger',
} as const;

export function finiteValue(value: number, min: number) {
  return Number.isFinite(value) ? value : min;
}

export function filledShare(value: number, min: number, max: number) {
  return Math.min(Math.max(((value - min) * 100) / (max - min), 0), 100) / 100 || 0;
}

/**
 * The value written out: by default the share as a percentage, with `format` the
 * value itself, with no more decimals on the way than it ends with.
 */
export function figureText(
  value: number,
  {
    end,
    min,
    max,
    format,
    locale,
  }: {
    end: number;
    min: number;
    max: number;
    format?: Intl.NumberFormatOptions;
    locale?: string;
  },
): string {
  if (!format) {
    return new Intl.NumberFormat(locale, { style: 'percent' }).format(filledShare(value, min, max));
  }
  const formatter = new Intl.NumberFormat(locale, format);
  if (value === end) return formatter.format(end);
  const decimals = String(end).split('.')[1]?.length ?? 0;
  return formatter.format(Number(value.toFixed(decimals)));
}
