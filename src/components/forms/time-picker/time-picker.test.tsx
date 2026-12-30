import { fireEvent, render, screen } from '@testing-library/react-native';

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
  const field = () => screen.getByRole('combobox', { name: 'Pick-up', ...hidden });

  await fireEvent.press(field());
  await placePopup();
  await fireEvent.press(screen.getByRole('button', { name: '2:30 PM', ...hidden }));

  expect(field().props.accessibilityValue).toEqual({ text: '2:30 PM' });
  expect(field().props.accessibilityState.expanded).toBe(false);
});
