import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Reanimated from 'react-native-reanimated';

import { Switch } from './switch';

test('turns on and off', async () => {
  const onCheckedChange = jest.fn();
  await render(<Switch label="Wi-Fi" onCheckedChange={onCheckedChange} />);
  const control = screen.getByRole('switch', { name: 'Wi-Fi' });
  expect(control).not.toBeChecked();

  await fireEvent.press(control);

  expect(onCheckedChange).toHaveBeenCalledWith(true);
  expect(screen.getByRole('switch')).toBeChecked();
});

test('does not move while disabled', async () => {
  const onCheckedChange = jest.fn();
  await render(<Switch aria-label="Wi-Fi" disabled onCheckedChange={onCheckedChange} />);

  await fireEvent.press(screen.getByRole('switch', { name: 'Wi-Fi' }));

  expect(onCheckedChange).not.toHaveBeenCalled();
});

test('cross-fades two thumbs instead of sliding under reduced motion', async () => {
  const reduced = jest.spyOn(Reanimated, 'useReducedMotion').mockReturnValue(true);
  await render(<Switch aria-label="Wi-Fi" />);

  expect(screen.queryByTestId('switch-thumb')).not.toBeOnTheScreen();
  reduced.mockRestore();
});

test('calls its own onPress after the change', async () => {
  const calls: unknown[] = [];
  await render(
    <Switch
      aria-label="Wi-Fi"
      defaultChecked
      onCheckedChange={(checked) => calls.push(checked)}
      onPress={() => calls.push('pressed')}
    />,
  );

  await fireEvent.press(screen.getByRole('switch'));

  expect(calls).toEqual([false, 'pressed']);
});
