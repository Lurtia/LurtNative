import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { placePopup } from '../../../test/popup';
import { Calendar } from './calendar';
import { DatePicker, DateRangePicker } from './date-picker';
import { dayOf, weeksOf } from './dates';

const draw = (element: ReactElement) => render(element, { wrapper: GestureHandlerRootView });
const today = new Date(2026, 11, 14);
const locale = 'en-US';
const hidden = { includeHiddenElements: true };
const day = (name: RegExp) => screen.getByRole('button', { name, ...hidden });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name, ...hidden }));

test('lays a month out in weeks from the day they start on', () => {
  const december = 2026 * 12 + 11;
  expect(weeksOf(december, 1)).toHaveLength(5);
  expect(weeksOf(december, 1)[0]![0]).toBe(dayOf(2026, 10, 30));
});

test('picks a day and turns the month', async () => {
  const onValueChange = jest.fn();
  await draw(<Calendar today={today} locale={locale} onValueChange={onValueChange} />);

  await fireEvent.press(day(/December 31, 2026/));
  expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 11, 31));
  expect(day(/December 31, 2026/)).toBeSelected();

  await press('Next month');
  expect(screen.getByText('January 2027')).toBeOnTheScreen();
});

test('refuses the days out of bounds and the disabled ones', async () => {
  await draw(
    <Calendar
      today={today}
      locale={locale}
      min={new Date(2026, 11, 10)}
      isDateDisabled={(date) => date.getDay() === 0}
    />,
  );

  expect(day(/December 9, 2026/)).toBeDisabled();
  expect(day(/December 20, 2026/)).toBeDisabled();
  expect(day(/December 15, 2026/)).toBeEnabled();
});

test('takes a range only from Apply', async () => {
  const onValueChange = jest.fn();
  await draw(
    <Calendar mode="range" confirm today={today} locale={locale} onValueChange={onValueChange} />,
  );

  await fireEvent.press(day(/December 18, 2026/));
  await fireEvent.press(day(/December 14, 2026/));
  expect(screen.getByText('5 days')).toBeOnTheScreen();
  expect(onValueChange).not.toHaveBeenCalled();

  await press('Apply');
  expect(onValueChange).toHaveBeenCalledWith({
    start: new Date(2026, 11, 14),
    end: new Date(2026, 11, 18),
  });
});

test('writes the picked date in the field and closes', async () => {
  const onValueChange = jest.fn();
  await draw(
    <DatePicker label="Due" today={today} locale={locale} onValueChange={onValueChange} />,
  );
  const field = () => screen.getByRole('button', { name: 'Due', ...hidden });
  expect(field().props.accessibilityValue).toEqual({ text: 'Select a date' });

  await fireEvent.press(field());
  await placePopup(380);
  await fireEvent.press(day(/December 31, 2026/));

  expect(field().props.accessibilityValue).toEqual({ text: 'December 31, 2026' });
  expect(onValueChange).toHaveBeenCalledWith(new Date(2026, 11, 31));
});

test('writes a range in the field', async () => {
  await draw(
    <DateRangePicker
      aria-label="Stay"
      locale={locale}
      defaultValue={{ start: new Date(2026, 11, 14), end: new Date(2026, 11, 18) }}
    />,
  );

  expect(screen.getByRole('button').props.accessibilityValue).toEqual({
    text: 'December 14, 2026 – December 18, 2026',
  });
});

test('shows a date that is none as no date', async () => {
  const none = new Date('nope');
  await draw(<DatePicker aria-label="Day" locale={locale} value={none} />);
  await draw(
    <DateRangePicker aria-label="Stay" locale={locale} value={{ start: none, end: today }} />,
  );
  await draw(<Calendar locale={locale} today={none} month={none} defaultMonth={today} />);

  expect(screen.getByText('December 2026')).toBeOnTheScreen();
});

test.each([
  ['a date', <DatePicker key="one" clearable defaultValue={today} aria-label="Due" />],
  [
    'a range',
    <DateRangePicker
      key="two"
      clearable
      aria-label="Due"
      defaultValue={{ start: today, end: today }}
    />,
  ],
])('takes %s away with the button under the calendar', async (kind, picker) => {
  await draw(picker);
  await fireEvent.press(screen.getByRole('button', { name: 'Due' }));
  await placePopup();

  await press('Clear');
  expect(screen.getByRole('button', { name: 'Due' })).toHaveAccessibilityValue({
    text: kind === 'a date' ? 'Select a date' : 'Select dates',
  });
});
