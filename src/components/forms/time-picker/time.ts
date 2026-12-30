/** A time is `'HH:mm'`, and counted in minutes from midnight. */
export interface TimeLimits {
  min?: string | undefined;
  max?: string | undefined;
  isTimeDisabled?: ((time: string) => boolean) | undefined;
}

export type HourCycle = 'h23' | 'h12';

export function toMinutes(time: string | null | undefined): number | null {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?$/.exec(time ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export const two = (value: number) => String(value).padStart(2, '0');

export const fromMinutes = (minutes: number) =>
  `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;

/** A `min` later than `max` runs over midnight. */
export function isAllowed(minutes: number, { min, max, isTimeDisabled }: TimeLimits): boolean {
  const low = toMinutes(min);
  const high = toMinutes(max);
  if (low !== null && high !== null && low > high) {
    if (minutes < low && minutes > high) return false;
  } else {
    if (low !== null && minutes < low) return false;
    if (high !== null && minutes > high) return false;
  }
  return !isTimeDisabled?.(fromMinutes(minutes));
}

export function minuteList(step: number, extra: readonly number[] = []): number[] {
  const size = Math.min(60, Math.max(1, Math.round(step) || 1));
  const list = new Set<number>(extra);
  for (let minute = 0; minute < 60; minute += size) list.add(minute);
  return [...list].sort((a, b) => a - b);
}

/** The allowed time closest to the wanted one, in the same hour if there is one. */
export function nearestAllowed(wanted: number, limits: TimeLimits, minutes: readonly number[]) {
  if (isAllowed(wanted, limits)) return wanted;
  let best = wanted;
  let score = Infinity;
  for (let hour = 0; hour < 24; hour++) {
    for (const minute of minutes) {
      const time = hour * 60 + minute;
      if (!isAllowed(time, limits)) continue;
      const apart = Math.abs(time - wanted) + (hour === Math.floor(wanted / 60) ? 0 : 24 * 60);
      if (apart < score) {
        best = time;
        score = apart;
      }
    }
  }
  return best;
}

/** How the clock of a locale counts. */
export function cycleOf(locale: string | undefined): HourCycle {
  const written = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).format(
    new Date(2000, 0, 1, 13),
  );
  return written.includes('13') ? 'h23' : 'h12';
}

export function formatTime(minutes: number, cycle: HourCycle) {
  if (cycle === 'h23') return fromMinutes(minutes);
  const hour = Math.floor(minutes / 60);
  return `${((hour + 11) % 12) + 1}:${two(minutes % 60)} ${hour < 12 ? 'AM' : 'PM'}`;
}
