import type { Meta, StoryObj } from '@storybook/react-native';

import { EventCalendar } from './event-calendar';
import type { CalendarEvent } from './event-calendar-model';

const today = new Date();
const at = (offset: number, hour = 0, minute = 0) =>
  new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, hour, minute);

const events: CalendarEvent[] = [
  { id: 'standup', title: 'Standup', start: at(0, 9), end: at(0, 9, 30), color: 'green' },
  { id: 'review', title: 'Design review', start: at(0, 9), end: at(0, 11) },
  { id: 'lunch', title: 'Team lunch', start: at(1, 12, 30), end: at(1, 14), color: 'amber' },
  { id: 'offsite', title: 'Offsite', start: at(2), end: at(3), allDay: true, color: 'violet' },
  { id: 'release', title: 'Release', start: at(-2, 15), color: 'pink' },
];

const meta: Meta<typeof EventCalendar> = {
  title: 'Data/EventCalendar',
  component: EventCalendar,
  args: { events },
};
export default meta;

type Story = StoryObj<typeof EventCalendar>;

export const Month: Story = {};
export const Week: Story = { args: { defaultView: 'week' } };
export const Loading: Story = { args: { events: [], loading: true } };
export const Polish: Story = { args: { locale: 'pl', weekStartsOn: 1 } };
