import { fireEvent, render, screen } from '@testing-library/react-native';
import { Dimensions, ScrollView, TextInput } from 'react-native';

import { placePopup } from '../../../test/popup';
import { TimeField } from './time-field';
import { TimePicker } from './time-picker';

const hidden = { includeHiddenElements: true };
const wheel = (name: string) => screen.getByRole('adjustable', { name });
const adjust = (name: string, actionName: 'increment' | 'decrement') =>
  fireEvent(wheel(name), 'accessibilityAction', { nativeEvent: { actionName } });

test('turns its wheels with the adjust actions of a screen reader', async () => {
  const onValueChange = jest.fn();
  await render(<TimePicker hourCycle="h23" defaultValue="14:30" onValueChange={onValueChange} />);

  await adjust('Hour', 'increment');
  await adjust('Minute', 'decrement');

  expect(onValueChange.mock.calls).toEqual([['15:30'], ['15:25']]);
});

test('starts on a minute of the wheel while nothing is picked', async () => {
  jest.useFakeTimers({ now: new Date(2026, 0, 1, 14, 16) });
  const onValueChange = jest.fn();
  await render(<TimePicker hourCycle="h23" onValueChange={onValueChange} />);

  await adjust('Hour', 'increment');

  expect(onValueChange).toHaveBeenCalledWith('15:15');
  jest.useRealTimers();
});

test('takes a typed time and a preset', async () => {
  const onValueChange = jest.fn();
  await render(<TimePicker type="typed" hourCycle="h23" onValueChange={onValueChange} />);

  await fireEvent.changeText(screen.getByLabelText('Hour'), '14');
  await fireEvent.changeText(screen.getByLabelText('Minute'), '45');
  expect(onValueChange).toHaveBeenLastCalledWith('14:45');

  await fireEvent.press(screen.getByRole('button', { name: '09:00' }));
  expect(onValueChange).toHaveBeenLastCalledWith('09:00');
});

test('offers slots and refuses the taken ones', async () => {
  const onValueChange = jest.fn();
  await render(
    <TimePicker
      type="slots"
      hourCycle="h23"
      slots={['09:00', { value: '09:30', disabled: true }]}
      onValueChange={onValueChange}
    />,
  );

  await fireEvent.press(screen.getByRole('button', { name: '09:00' }));

  expect(onValueChange).toHaveBeenCalledWith('09:00');
  expect(screen.getByRole('button', { name: '09:30' })).toBeDisabled();
});

test('writes the picked slot in the field and closes', async () => {
  await render(<TimeField label="Pick-up" type="slots" hourCycle="h12" slots={['14:30']} />);
  const field = () => screen.getByRole('button', { name: 'Pick-up', ...hidden });

  await fireEvent.press(field());
  await placePopup();
  await fireEvent.press(screen.getByRole('button', { name: '2:30 PM', ...hidden }));

  expect(field().props.accessibilityValue).toEqual({ text: '2:30 PM' });
  expect(field().props.accessibilityState.expanded).toBe(false);
});

const type = (name: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(name), text);

test('goes on after a digit that no hour or minute starts with', async () => {
  const onValueChange = jest.fn();
  await render(<TimePicker type="typed" hourCycle="h12" onValueChange={onValueChange} />);
  const focus = jest.spyOn(TextInput.prototype, 'focus');
  focus.mockClear();

  await type('Hour', '9');

  expect(onValueChange).toHaveBeenLastCalledWith('09:00');
  // To the minutes.
  expect(focus.mock.instances.at(-1)).toHaveProperty('props.aria-label', 'Minute');
  await type('Minute', '4');
  await type('Minute', '45');
  expect(onValueChange).toHaveBeenLastCalledWith('09:45');
  focus.mockRestore();
});

test('starts a box afresh when the digits in it arrived with the focus', async () => {
  const onValueChange = jest.fn();
  await render(<TimePicker type="typed" hourCycle="h12" onValueChange={onValueChange} />);
  await type('Hour', '9');

  // The 00 of the new time was not selected: the view adds the digit to it.
  await type('Minute', '004');
  expect(onValueChange).toHaveBeenLastCalledWith('09:04');
  expect(screen.getByLabelText('Minute').props.value).toBe('4');
  await type('Minute', '45');
  expect(onValueChange).toHaveBeenLastCalledWith('09:45');
});

test('takes the closest time in place of a typed one outside its limits', async () => {
  const onValueChange = jest.fn();
  await render(
    <TimePicker
      type="typed"
      hourCycle="h23"
      min="09:15"
      max="17:30"
      defaultValue="10:45"
      onValueChange={onValueChange}
    />,
  );

  await type('Hour', '23');
  expect(onValueChange.mock.calls).toEqual([['17:30']]);

  await type('Hour', '1');
  await fireEvent(screen.getByLabelText('Hour'), 'blur');
  expect(onValueChange.mock.calls).toEqual([['17:30'], ['09:15']]);
});

test('does not take a typed time that is refused', async () => {
  const onValueChange = jest.fn();
  await render(
    <TimePicker
      type="typed"
      hourCycle="h23"
      isTimeDisabled={(time) => time === '12:00'}
      defaultValue="10:00"
      onValueChange={onValueChange}
    />,
  );

  await type('Hour', '12');

  expect(onValueChange).not.toHaveBeenCalledWith('12:00');
  expect(onValueChange).toHaveBeenLastCalledWith('12:01');
});

test('reads an hour of a 12-hour clock in the half of the day that has it', async () => {
  const onValueChange = jest.fn();
  await render(
    <TimePicker
      type="typed"
      hourCycle="h12"
      min="09:00"
      max="17:00"
      defaultValue="10:00"
      onValueChange={onValueChange}
    />,
  );

  await type('Hour', '3');

  expect(onValueChange.mock.calls).toEqual([['15:00']]);
});

test('keeps AM and PM inside the limits', async () => {
  const onValueChange = jest.fn();
  await render(
    <TimePicker
      type="typed"
      hourCycle="h12"
      min="09:00"
      max="17:00"
      defaultValue="10:00"
      onValueChange={onValueChange}
    />,
  );

  await fireEvent.press(screen.getByRole('togglebutton', { name: 'PM' }));
  expect(onValueChange.mock.calls).toEqual([['17:00']]);
});

test('has no PM where the afternoon is closed', async () => {
  await render(<TimePicker type="typed" hourCycle="h12" max="11:00" defaultValue="10:00" />);

  expect(screen.getByRole('togglebutton', { name: 'PM' })).toBeDisabled();
});

test('turns a wheel back from a value the app does not take', async () => {
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo');
  await render(<TimePicker hourCycle="h23" value="14:30" />);
  scrollTo.mockClear();

  // The row under the hour: 15.
  await fireEvent.press(screen.getAllByText('15', hidden)[2]!);

  const offsets = scrollTo.mock.calls.map(([to]) => (to as { y: number }).y);
  expect(offsets).toHaveLength(2);
  expect(offsets[1]).not.toBe(offsets[0]);
  scrollTo.mockRestore();
});

test('takes sheetOnPhones as the other fields do', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
  await render(<TimeField label="Pick-up" sheetOnPhones defaultOpen />);
  expect(screen.getByTestId('sheet-swipe-away', { includeHiddenElements: true })).toBeTruthy();
  jest.restoreAllMocks();
});
