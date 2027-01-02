import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { Button } from '../../forms/button';
import { Alert } from './alert';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('says what happened and can be dismissed', async () => {
  const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const onOpenChange = jest.fn();
  await render(
    <Alert
      tone="danger"
      title="Upload failed"
      description="Try again."
      action={<Button>Retry</Button>}
      onOpenChange={onOpenChange}
    />,
  );
  expect(screen.getByText('Upload failed')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Retry' })).toBeOnTheScreen();
  expect(say).toHaveBeenCalledWith('Upload failed. Try again.');

  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  await act(async () => jest.runAllTimers());

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(screen.queryByText('Upload failed')).not.toBeOnTheScreen();
});

test('can be without a dismiss button', async () => {
  await render(<Alert title="Saved" closeButton={false} />);
  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});
