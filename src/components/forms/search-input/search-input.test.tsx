import { fireEvent, render, screen } from '@testing-library/react-native';

import { SearchInput } from './search-input';

test('empties itself from the clear button, which only a filled field has', async () => {
  const onValueChange = jest.fn();
  await render(<SearchInput aria-label="Search orders" onValueChange={onValueChange} />);
  expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText('Search orders'), 'lamp');
  await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));

  expect(onValueChange).toHaveBeenLastCalledWith('');
  expect(screen.getByLabelText('Search orders')).toHaveDisplayValue('');
  expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeOnTheScreen();
});

test('shows the shortcut while empty', async () => {
  await render(<SearchInput aria-label="Search" shortcut="⌘K" shortcutLabel="Command K" />);
  expect(screen.getByText('⌘K')).toBeOnTheScreen();

  await fireEvent.changeText(screen.getByLabelText('Search'), 'a');

  expect(screen.queryByText('⌘K')).not.toBeOnTheScreen();
});

test('has no clear button while disabled', async () => {
  await render(<SearchInput aria-label="Search" defaultValue="lamp" disabled />);

  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});
