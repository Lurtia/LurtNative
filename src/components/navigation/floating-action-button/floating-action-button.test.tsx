import { fireEvent, render, screen } from '@testing-library/react-native';

import { FloatingActionButton } from './floating-action-button';

test('is a button named by its label, even folded', async () => {
  const onPress = jest.fn();
  await render(
    <FloatingActionButton icon={null} label="Compose" extended={false} onPress={onPress} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Compose' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('takes a name of its own when it is only an icon', async () => {
  await render(<FloatingActionButton icon={null} aria-label="Add" />);
  expect(screen.getByRole('button', { name: 'Add' })).toBeOnTheScreen();
});

test('is out of reach while hidden', async () => {
  await render(<FloatingActionButton icon={null} aria-label="Add" shown={false} />);
  expect(screen.queryByRole('button', { name: 'Add' })).not.toBeOnTheScreen();
});

test('does nothing while disabled', async () => {
  const onPress = jest.fn();
  await render(<FloatingActionButton icon={null} aria-label="Add" disabled onPress={onPress} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Add' }));
  expect(onPress).not.toHaveBeenCalled();
});
