import { fireEvent, render, screen } from '@testing-library/react-native';

import { Checkbox } from './checkbox';

test('toggles from a press anywhere in its row', async () => {
  const onCheckedChange = jest.fn();
  await render(<Checkbox label="Remember me" onCheckedChange={onCheckedChange} />);

  await fireEvent.press(screen.getByText('Remember me'));

  expect(onCheckedChange).toHaveBeenCalledWith(true);
  expect(screen.getByRole('checkbox', { name: 'Remember me' })).toBeChecked();
});

test('reads its description as a hint', async () => {
  await render(<Checkbox label="News" description="Once a month" />);

  expect(screen.getByRole('checkbox').props.accessibilityHint).toBe('Once a month');
});

test('is mixed while indeterminate', async () => {
  await render(<Checkbox aria-label="All" indeterminate />);

  expect(screen.getByRole('checkbox', { name: 'All' })).toBePartiallyChecked();
});

test('does not toggle while disabled', async () => {
  const onCheckedChange = jest.fn();
  await render(<Checkbox label="News" disabled onCheckedChange={onCheckedChange} />);

  await fireEvent.press(screen.getByRole('checkbox'));

  expect(screen.getByRole('checkbox')).toBeDisabled();
  expect(onCheckedChange).not.toHaveBeenCalled();
});
