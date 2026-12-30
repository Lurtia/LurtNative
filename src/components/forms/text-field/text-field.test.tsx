import { fireEvent, render, screen } from '@testing-library/react-native';
import { Mail } from 'lucide-react-native';
import { AccessibilityInfo } from 'react-native';

import { TextField } from './text-field';

test('is named by its label and reads its helper text', async () => {
  await render(<TextField label="Email" helper="We never share it" />);

  const input = screen.getByLabelText('Email');
  expect(input.props.accessibilityHint).toBe('We never share it');
  expect(screen.getByText('We never share it')).toBeOnTheScreen();
});

test('reports each change, controlled or not', async () => {
  const onValueChange = jest.fn();
  await render(<TextField label="Name" defaultValue="Ada" onValueChange={onValueChange} />);

  await fireEvent.changeText(screen.getByLabelText('Name'), 'Grace');

  expect(onValueChange).toHaveBeenCalledWith('Grace');
  expect(screen.getByDisplayValue('Grace')).toBeOnTheScreen();
});

test('keeps the value of its caller', async () => {
  await render(<TextField label="Name" value="Ada" />);

  await fireEvent.changeText(screen.getByLabelText('Name'), 'Grace');

  expect(screen.getByDisplayValue('Ada')).toBeOnTheScreen();
});

test('shows an error in place of the helper text and announces it', async () => {
  await render(<TextField label="Email" helper="Work address" error="Add an @" />);

  expect(screen.getByRole('alert', { name: 'Add an @' })).toBeOnTheScreen();
  expect(screen.queryByText('Work address')).not.toBeOnTheScreen();
  expect(screen.getByLabelText('Email').props.accessibilityHint).toBe('Add an @');
});

test('cannot be typed in while disabled', async () => {
  await render(<TextField label="Email" disabled leadingIcon={<Mail />} />);

  const input = screen.getByLabelText('Email');
  expect(input.props.editable).toBe(false);
  expect(input).toBeDisabled();
});

test('is busy while loading, and says so', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<TextField label="Email" loading />);

  expect(screen.getByLabelText('Email')).toBeBusy();
  expect(screen.getByTestId('loading-line')).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledWith('Loading');
});

test('leaves the screen in view while typed in on Android held sideways', async () => {
  await render(<TextField label="Name" />);

  expect(screen.getByLabelText('Name').props.disableFullscreenUI).toBe(true);
});
