import { fireEvent, render, screen } from '@testing-library/react-native';

import { OtpInput } from './otp-input';

const hidden = { includeHiddenElements: true };

test('keeps only what may be typed, up to its length', async () => {
  const onValueChange = jest.fn();
  const onValueComplete = jest.fn();
  await render(
    <OtpInput
      label="Code"
      length={4}
      onValueChange={onValueChange}
      onValueComplete={onValueComplete}
    />,
  );

  await fireEvent.changeText(screen.getByLabelText('Code'), 'a12 3');
  expect(onValueChange).toHaveBeenLastCalledWith('123');
  expect(onValueComplete).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Code'), '123456');
  expect(onValueComplete).toHaveBeenCalledWith('1234');
});

test('draws a circle per character, and dots when masked', async () => {
  await render(<OtpInput aria-label="Code" defaultValue="42" mask />);

  expect(screen.getAllByTestId('otp-cell', hidden)).toHaveLength(6);
  expect(screen.getAllByText('•', hidden)).toHaveLength(2);
  expect(screen.getByLabelText('Code').props.accessibilityValue).toEqual({
    text: '2 digits entered',
  });
});

test('runs a wave while loading', async () => {
  await render(<OtpInput aria-label="Code" loading />);

  expect(screen.getAllByTestId('otp-wave', hidden)).toHaveLength(6);
  expect(screen.getByLabelText('Code').props['aria-busy']).toBe(true);
});

test('asks the system for the code from a message', async () => {
  await render(<OtpInput aria-label="Code" />);

  expect(screen.getByLabelText('Code').props.textContentType).toBe('oneTimeCode');
});
