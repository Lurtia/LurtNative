// A date is handled as the number of its day, so that no time zone or daylight
// saving can move it.

const length = 86_400_000;

export const mod = (value: number, by: number) => ((value % by) + by) % by;

export function dayOf(year: number, month: number, date: number) {
  const at = new Date(0);
  at.setUTCFullYear(year, month, date);
  return Math.round(at.getTime() / length);
}

export function dayParts(day: number) {
  const at = new Date(day * length);
  return { year: at.getUTCFullYear(), month: at.getUTCMonth(), date: at.getUTCDate() };
}

export function toDay(date: Date | null | undefined): number | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  return dayOf(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Midnight of that day, where the user is. */
export function fromDay(day: number) {
  const { year, month, date } = dayParts(day);
  const result = new Date(2000, 0, 1);
  result.setFullYear(year, month, date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/** Sunday is 0. */
export const weekdayOf = (day: number) => mod(day + 4, 7);

/** Months counted from year 0, so that they can be added up. */
export function monthOf(day: number) {
  const { year, month } = dayParts(day);
  return year * 12 + month;
}

export const firstOfMonth = (month: number) => dayOf(Math.floor(month / 12), mod(month, 12), 1);

export const startOfWeek = (day: number, weekStartsOn: number) =>
  day - mod(weekdayOf(day) - weekStartsOn, 7);

/** The weeks a month is drawn in, with the days of its neighbours around it. */
export function weeksOf(month: number, weekStartsOn: number) {
  const first = startOfWeek(firstOfMonth(month), weekStartsOn);
  const count = Math.ceil((firstOfMonth(month + 1) - first) / 7);
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => first + week * 7 + index),
  );
}

/** Whether a range between two days holds a refused one. */
export function runsOver(
  from: number,
  to: number,
  isDisabledDay: ((day: number) => boolean) | undefined,
) {
  if (!isDisabledDay) return false;
  for (let day = Math.min(from, to); day <= Math.max(from, to); day++) {
    if (isDisabledDay(day)) return true;
  }
  return false;
}
