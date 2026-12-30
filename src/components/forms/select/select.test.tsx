import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { Select } from './select';

const colors = [
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { label: 'More', options: [{ value: 'blue', label: 'Blue', disabled: true }] },
];

// Behind the open sheet, which is modal, so out of a screen reader's reach.
const hidden = { includeHiddenElements: true };
const field = () => screen.getByRole('combobox', { name: 'Colour', ...hidden });

test('shows the placeholder, then the picked option, and closes', async () => {
  const onValueChange = jest.fn();
  await render(<Select label="Colour" options={colors} onValueChange={onValueChange} />);
  expect(screen.getByText('Choose an option')).toBeOnTheScreen();
  expect(field()).not.toBeExpanded();

  await fireEvent.press(field());
  expect(field()).toBeExpanded();
  expect(screen.getByRole('header', { name: 'More' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Green' }));

  expect(onValueChange).toHaveBeenCalledWith('green');
  expect(field()).not.toBeExpanded();
  expect(screen.getByText('Green')).toBeOnTheScreen();
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
});

test('marks the picked option', async () => {
  await render(<Select label="Colour" options={colors} defaultValue="red" defaultOpen />);

  expect(screen.getByRole('radio', { name: 'Red' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Green' })).not.toBeChecked();
});

test('picks several and stays open', async () => {
  const onValueChange = jest.fn();
  await render(
    <Select label="Colour" options={colors} multiple defaultOpen onValueChange={onValueChange} />,
  );

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Red' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Green' }));

  expect(onValueChange).toHaveBeenLastCalledWith(['red', 'green']);
  expect(screen.getByText('Red, Green', hidden)).toBeOnTheScreen();
  expect(field()).toBeExpanded();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Red' }));
  expect(onValueChange).toHaveBeenLastCalledWith(['green']);
});

test('does not pick a disabled option', async () => {
  const onValueChange = jest.fn();
  await render(
    <Select label="Colour" options={colors} defaultOpen onValueChange={onValueChange} />,
  );

  const blue = screen.getByRole('radio', { name: 'Blue' });
  await fireEvent.press(blue);

  expect(blue).toBeDisabled();
  expect(onValueChange).not.toHaveBeenCalled();
});

test('filters what it shows and tells a screen reader how many are left', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<Select label="Colour" options={colors} searchable defaultOpen />);
  const search = screen.getByLabelText('Search…');

  await fireEvent.changeText(search, 'gre');

  expect(screen.getByRole('radio', { name: 'Green' })).toBeOnTheScreen();
  expect(screen.queryByRole('radio', { name: 'Red' })).not.toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: 'More' })).not.toBeOnTheScreen();
  expect(announce).toHaveBeenCalledWith('1 result');

  await fireEvent.changeText(search, 'zzz');
  expect(screen.getByText('No results')).toBeOnTheScreen();
});

test('does not open while disabled', async () => {
  await render(<Select label="Colour" options={colors} disabled defaultOpen />);

  await fireEvent.press(field());

  expect(field()).toBeDisabled();
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
});

test('shows its error and takes its name from aria-label', async () => {
  await render(<Select aria-label="Colour" options={colors} error="Pick one" />);

  expect(screen.getByRole('alert', { name: 'Pick one' })).toBeOnTheScreen();
  expect(field().props.accessibilityHint).toBe('Pick one');
});
