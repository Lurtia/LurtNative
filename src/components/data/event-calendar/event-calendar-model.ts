import { fromDay, toDay } from '../../forms/date-picker/dates';

/** An event of an `EventCalendar`. */
export interface CalendarEvent {
  /** A key that stays with the event. */
  id: string;
  title: string;
  start: Date;
  /** When it ends. Without it a timed event lasts an hour, an all-day one a day. */
  end?: Date;
  /** Has no time of day. `end` is then its last day. @default false */
  allDay?: boolean;
  /** @default 'blue' */
  color?: 'blue' | 'violet' | 'pink' | 'green' | 'amber' | 'cyan';
}

const hour = 3_600_000;

export const endOf = (event: CalendarEvent) =>
  event.end && event.end.getTime() >= event.start.getTime()
    ? event.end
    : new Date(event.start.getTime() + (event.allDay ? 0 : hour));

/** The first and the last day an event is on. One that ends at midnight is not on that day. */
export function daysOfEvent(event: CalendarEvent): [number, number] | null {
  const first = toDay(event.start);
  if (first === null) return null;
  const end = endOf(event);
  const last = toDay(end) ?? first;
  const atMidnight = !event.allDay && end.getTime() === fromDay(last).getTime();
  return [first, atMidnight && last > first ? last - 1 : last];
}

/** The events of each day from `from` to `to`: all-day ones first, then by start. */
export function eventsByDay(events: readonly CalendarEvent[], from: number, to: number) {
  const byDay = new Map<number, CalendarEvent[]>();
  const sorted = [...events].sort(
    (a, b) =>
      Number(Boolean(b.allDay)) - Number(Boolean(a.allDay)) ||
      a.start.getTime() - b.start.getTime() ||
      a.title.localeCompare(b.title),
  );
  for (const event of sorted) {
    const days = daysOfEvent(event);
    if (!days) continue;
    for (let day = Math.max(from, days[0]); day <= Math.min(to, days[1]); day++) {
      const list = byDay.get(day);
      if (list) list.push(event);
      else byDay.set(day, [event]);
    }
  }
  return byDay;
}

/** Minutes of the clock from the start of `day`, within that day. */
export function minutesOn(date: Date, day: number) {
  const on = toDay(date)!;
  if (on < day) return 0;
  if (on > day) return 24 * 60;
  return date.getHours() * 60 + date.getMinutes();
}

export interface Placed {
  event: CalendarEvent;
  /** Minutes from midnight. */
  from: number;
  to: number;
  /** Which of `lanes` columns it takes, where events overlap. */
  lane: number;
  lanes: number;
}

/** The shortest an event is drawn, in minutes, so that its title can be read and pressed. */
const least = 30;

/** Puts overlapping timed events of a day side by side. */
export function placeEvents(events: readonly CalendarEvent[], day: number): Placed[] {
  const items = events
    .filter((event) => !event.allDay)
    .map((event) => {
      const from = Math.min(minutesOn(event.start, day), 24 * 60 - least);
      const to = Math.max(minutesOn(endOf(event), day), from + least);
      return { event, from, to, lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.from - b.from || b.to - a.to);

  let cluster: Placed[] = [];
  let ends: number[] = [];
  const close = () => {
    for (const item of cluster) item.lanes = ends.length;
    cluster = [];
    ends = [];
  };
  for (const item of items) {
    if (ends.length && item.from >= Math.max(...ends)) close();
    const free = ends.findIndex((end) => end <= item.from);
    item.lane = free === -1 ? ends.length : free;
    ends[item.lane] = item.to;
    cluster.push(item);
  }
  close();
  return items;
}
