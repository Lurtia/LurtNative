import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { EventCalendar, type EventCalendarProps } from './event-calendar';
import { daysOfEvent, placeEvents, type CalendarEvent } from './event-calendar-model';

const at = (day: number, hour = 0, minute = 0) => new Date(2026, 9, day, hour, minute);

const events: CalendarEvent[] = [
  { id: 'standup', title: 'Standup', start: at(14, 9), end: at(14, 9, 15), color: 'green' },
  { id: 'review', title: 'Design review', start: at(14, 9), end: at(14, 11) },
  { id: 'offsite', title: 'Offsite', start: at(15), end: at(16), allDay: true },
];

const calendar = (props: Partial<EventCalendarProps> = {}) => (
  <EventCalendar events={events} today={at(14)} locale="en-GB" {...props} />
);

const draw = (props?: Partial<EventCalendarProps>) =>
  render(calendar(props), { wrapper: GestureHandlerRootView });

/** Lays the calendar out as wide as a phone or a tablet shows it. */
async function lay(width: number) {
  const [body] = screen.container.queryAll((node) => typeof node.props.onLayout === 'function');
  await act(async () => body!.props.onLayout({ nativeEvent: { layout: { width } } }));
}

test('ends an event that stops at midnight the day before', () => {
  const days = daysOfEvent({ id: 'late', title: 'Late', start: at(1, 22), end: at(2) })!;
  expect(days[1]).toBe(days[0]);
});

test('puts overlapping events side by side', () => {
  const day = daysOfEvent(events[0]!)![0];
  const placed = placeEvents(events, day);
  expect(placed.map((item) => [item.lane, item.lanes])).toEqual([
    [0, 2],
    [1, 2],
  ]);
});

test('lists the events of the selected day and selects another', async () => {
  const onDateChange = jest.fn();
  const onEventPress = jest.fn();
  await draw({ onDateChange, onEventPress });
  expect(screen.getByRole('header', { name: 'October 2026' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /^Standup, 0?9:00/ }));
  expect(onEventPress).toHaveBeenCalledWith(events[0]);

  await fireEvent.press(screen.getByRole('button', { name: /Thursday.*15 October.*1 event/ }));
  expect(onDateChange).toHaveBeenLastCalledWith(at(15));
  expect(screen.getByRole('button', { name: 'Offsite, All day' })).toBeOnTheScreen();
});

test('goes through the months, by button and by swipe, and back to today', async () => {
  await draw({ defaultDate: new Date(2027, 0, 31) });
  await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
  expect(screen.getByRole('header', { name: 'February 2027' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /28 February/ })).toBeSelected();

  await act(async () =>
    fireGestureHandler(getByGestureTestId('event-calendar-swipe'), [
      { state: State.BEGAN, translationX: 0 },
      { state: State.ACTIVE, translationX: 80 },
      { state: State.END, translationX: 80 },
    ]),
  );
  expect(screen.getByRole('header', { name: 'January 2027' })).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Today' }));
  expect(screen.getByRole('header', { name: 'October 2026' })).toBeOnTheScreen();
});

test('shows a week as a list on a phone and as a grid of hours on a tablet', async () => {
  const onViewChange = jest.fn();
  await draw({ onViewChange });
  await lay(360);
  await fireEvent.press(screen.getByRole('radio', { name: 'Week' }));
  expect(onViewChange).toHaveBeenLastCalledWith('week');
  expect(screen.getByRole('header', { name: '12 Oct – 18 Oct 2026' })).toBeOnTheScreen();
  expect(screen.getAllByText('No events').length).toBeGreaterThan(0);

  await lay(700);
  expect(screen.queryByText('No events')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Design review, 0?9:00 – 11:00$/ })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Next week' }));
  expect(screen.getByRole('header', { name: '19 Oct – 25 Oct 2026' })).toBeOnTheScreen();
});

test('says that events are loading', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await draw({ loading: true });
  expect(announce).toHaveBeenCalledWith('Loading events');
});
