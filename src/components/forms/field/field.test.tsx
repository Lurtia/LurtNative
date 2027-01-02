import { render, screen } from '@testing-library/react-native';

import { TextField } from '../text-field/text-field';
import { Field } from './field';

test('names and describes the control inside it', async () => {
  await render(
    <Field
      label="Email"
      description="We only write about orders"
      message="Looks good"
      status="valid"
    >
      <TextField />
    </Field>,
  );

  const input = screen.getByLabelText('Email');
  expect(input.props.accessibilityHint).toBe('We only write about orders. Looks good');
  expect(screen.getByText('Looks good')).toBeOnTheScreen();
});

test('announces an invalid message', async () => {
  await render(
    <Field label="Email" status="invalid" message="Add an @">
      <TextField />
    </Field>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Add an @');
});

test('disables the control inside it', async () => {
  await render(
    <Field label="Email" disabled required>
      <TextField />
    </Field>,
  );

  const input = screen.getByLabelText('Email');
  expect(input).toBeDisabled();
  expect(input.props.accessibilityHint).toBe('Required');
});

test('lets the control keep its own name', async () => {
  await render(
    <Field label="Outer">
      <TextField aria-label="Inner" />
    </Field>,
  );

  expect(screen.getByLabelText('Inner')).toBeOnTheScreen();
});
