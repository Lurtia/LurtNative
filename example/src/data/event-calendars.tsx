import { EventCalendar, useToastManager, type CalendarEvent } from '@lurtia/lurt-native';

const now = new Date();
const at = (offset: number, hour = 0, minute = 0) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, hour, minute);

const events: CalendarEvent[] = [
  { id: 'standup', title: 'Standup', start: at(0, 9), end: at(0, 9, 30), color: 'green' },
  { id: 'review', title: 'Design review', start: at(0, 9), end: at(0, 11) },
  { id: 'one', title: '1:1 with Ola', start: at(0, 14, 30), color: 'cyan' },
  { id: 'lunch', title: 'Team lunch', start: at(1, 12, 30), end: at(1, 14), color: 'amber' },
  { id: 'offsite', title: 'Offsite', start: at(2), end: at(3), allDay: true, color: 'violet' },
  { id: 'release', title: 'Release', start: at(-2, 15), end: at(-2, 16), color: 'pink' },
  { id: 'planning', title: 'Sprint planning', start: at(7, 10), end: at(7, 12) },
  { id: 'holiday', title: 'Holiday', start: at(-9), allDay: true, color: 'amber' },
];

export function EventCalendars() {
  const toast = useToastManager();
  return (
    <EventCalendar events={events} onEventPress={(event) => toast.add({ title: event.title })} />
  );
}
