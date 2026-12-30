import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { PasswordInput } from './password-input';
import { PasswordRequirement } from './password-requirement';
import { PasswordStrength } from './password-strength';

test('shows and hides what was typed', async () => {
  const onRevealedChange = jest.fn();
  await render(<PasswordInput label="Password" onRevealedChange={onRevealedChange} />);
  const input = screen.getByLabelText('Password');
  expect(input.props.secureTextEntry).toBe(true);

  await fireEvent.press(screen.getByRole('togglebutton', { name: 'Show password' }));

  expect(onRevealedChange).toHaveBeenCalledWith(true);
  expect(input.props.secureTextEntry).toBe(false);
  expect(screen.getByRole('togglebutton').props.accessibilityState.checked).toBe(true);
});

test('asks for a new password where one is made', async () => {
  await render(<PasswordInput aria-label="New password" autoComplete="new-password" />);

  expect(screen.getByLabelText('New password').props.textContentType).toBe('newPassword');
});

test('reads a rule with whether it is met, and announces a change', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const rule = (met: boolean) => <PasswordRequirement met={met}>A number</PasswordRequirement>;
  const { rerender } = await render(rule(false));
  expect(screen.getByLabelText('Missing: A number')).toBeOnTheScreen();

  await rerender(rule(true));

  expect(screen.getByLabelText('Met: A number')).toBeOnTheScreen();
  expect(announce).toHaveBeenCalledWith('Met: A number');
});

test('fills the bars of its level', async () => {
  await render(<PasswordStrength level="fair" />);

  expect(screen.getAllByTestId('strength-filled')).toHaveLength(2);
  expect(screen.getByRole('progressbar', { name: 'Password strength' })).toHaveAccessibilityValue({
    now: 2,
    max: 4,
  });
});
