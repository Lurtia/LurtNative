import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { NumberInput } from './number-input';

const increase = () => screen.getByRole('button', { name: 'Increase' });
const decrease = () => screen.getByRole('button', { name: 'Decrease' });

test('steps with its buttons and commits each press', async () => {
  const onValueCommitted = jest.fn();
  await render(<NumberInput label="Guests" defaultValue={2} onValueCommitted={onValueCommitted} />);

  await fireEvent.press(increase());
  await fireEvent.press(increase());
  await fireEvent.press(decrease());

  expect(screen.getByLabelText('Guests')).toHaveDisplayValue('3');
  expect(onValueCommitted.mock.calls).toEqual([[3], [4], [3]]);
});

test('stops at its limits', async () => {
  await render(<NumberInput aria-label="Guests" defaultValue={1} min={1} max={2} />);
  expect(decrease()).toBeDisabled();

  await fireEvent.press(increase());

  expect(increase()).toBeDisabled();
});

test('clamps a typed value when the field is left', async () => {
  const onValueChange = jest.fn();
  await render(<NumberInput aria-label="Guests" max={10} onValueChange={onValueChange} />);
  const input = screen.getByLabelText('Guests');

  await fireEvent(input, 'focus');
  await fireEvent.changeText(input, '42');
  await fireEvent(input, 'blur');

  expect(onValueChange.mock.calls).toEqual([[42], [10]]);
  expect(input).toHaveDisplayValue('10');
});

test('answers the adjust actions of a screen reader', async () => {
  await render(<NumberInput aria-label="Guests" defaultValue={2} />);
  const input = screen.getByLabelText('Guests');

  await fireEvent(input, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });

  expect(input).toHaveDisplayValue('3');
});

test('does not step while read only', async () => {
  await render(<NumberInput aria-label="Guests" defaultValue={2} readOnly />);

  expect(increase()).toBeDisabled();
  expect(decrease()).toBeDisabled();
});

test('commits once when a held button reaches the limit', async () => {
  jest.useFakeTimers();
  const onValueCommitted = jest.fn();
  await render(
    <NumberInput
      aria-label="Guests"
      defaultValue={1}
      max={3}
      onValueCommitted={onValueCommitted}
    />,
  );

  await fireEvent(increase(), 'longPress');
  await act(async () => jest.advanceTimersByTime(2000));

  expect(screen.getByLabelText('Guests')).toHaveDisplayValue('3');
  expect(onValueCommitted.mock.calls).toEqual([[3]]);
  jest.useRealTimers();
});

test('goes on from the value a parent answers with', async () => {
  const onValueCommitted = jest.fn();
  function Capped() {
    const [value, setValue] = useState<number | null>(10);
    return (
      <NumberInput
        aria-label="Guests"
        value={value}
        onValueChange={(next) => setValue(next === null ? null : Math.min(next, 10))}
        onValueCommitted={onValueCommitted}
      />
    );
  }
  await render(<Capped />);

  await fireEvent.press(increase());
  await fireEvent.press(decrease());

  expect(screen.getByLabelText('Guests')).toHaveDisplayValue('9');
  expect(onValueCommitted.mock.calls).toEqual([[10], [9]]);
});

test('commits a press that takes the field away', async () => {
  const onValueCommitted = jest.fn();
  function Row() {
    const [count, setCount] = useState(1);
    return count === 0 ? null : (
      <NumberInput
        aria-label="Guests"
        value={count}
        onValueChange={(next) => setCount(next ?? 0)}
        onValueCommitted={onValueCommitted}
      />
    );
  }
  await render(<Row />);

  await fireEvent.press(decrease());

  expect(onValueCommitted.mock.calls).toEqual([[0]]);
});
