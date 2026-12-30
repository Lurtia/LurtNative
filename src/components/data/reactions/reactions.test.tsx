import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Reactions, type Reaction } from './reactions';

const some: Reaction[] = [
  { emoji: '👍', count: 2, reacted: true, users: ['Ada', 'You'] },
  { emoji: '🎉', count: 1, users: ['Alan'] },
];

test('adds and takes back the reaction of the current user', async () => {
  const onValueChange = jest.fn();
  await render(<Reactions defaultValue={some} onValueChange={onValueChange} />, {
    wrapper: GestureHandlerRootView,
  });

  const up = screen.getByRole('button', { name: '👍 2: Ada and You' });
  expect(up).toBeSelected();
  await fireEvent.press(up);
  expect(onValueChange).toHaveBeenLastCalledWith(expect.anything(), {
    emoji: '👍',
    action: 'remove',
  });
  expect(screen.getByRole('button', { name: '👍 1: Ada' })).not.toBeSelected();

  await fireEvent.press(screen.getByRole('button', { name: '🎉 1: Alan' }));
  expect(screen.getByRole('button', { name: '🎉 2: Alan and You' })).toBeSelected();
});

test('cannot be changed when read-only', async () => {
  await render(<Reactions defaultValue={some} readOnly />, { wrapper: GestureHandlerRootView });
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByLabelText('🎉 1: Alan')).toBeOnTheScreen();
});

test('does nothing when disabled', async () => {
  const onValueChange = jest.fn();
  await render(<Reactions defaultValue={some} disabled onValueChange={onValueChange} />, {
    wrapper: GestureHandlerRootView,
  });
  await fireEvent.press(screen.getByRole('button', { name: '🎉 1: Alan' }));
  expect(screen.getByRole('button', { name: 'Add reaction' })).toBeDisabled();
  expect(onValueChange).not.toHaveBeenCalled();
});
