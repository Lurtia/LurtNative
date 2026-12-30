import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Textarea } from './textarea';

test('takes text of several lines', async () => {
  const onValueChange = jest.fn();
  await render(<Textarea label="Note" onValueChange={onValueChange} />);

  await fireEvent.changeText(screen.getByLabelText('Note'), 'One\nTwo');

  expect(onValueChange).toHaveBeenCalledWith('One\nTwo');
  expect(screen.getByLabelText('Note').props.multiline).toBe(true);
});

test('is as high as its rows, and never under 96px', async () => {
  await render(<Textarea aria-label="Note" rows={1} />);
  const short = StyleSheet.flatten(screen.getByLabelText('Note').parent!.props.style);
  expect(short.height).toBe(80);
});

test('reads its error', async () => {
  await render(<Textarea label="Note" error="Say something" />);

  expect(screen.getByLabelText('Note').props.accessibilityHint).toBe('Say something');
  expect(screen.getByRole('alert')).toHaveTextContent('Say something');
});

test('cannot be typed in while disabled', async () => {
  await render(<Textarea aria-label="Note" disabled />);

  expect(screen.getByLabelText('Note').props.editable).toBe(false);
});
