import { act, render } from '@testing-library/react-native';
import { useState } from 'react';
import type * as React from 'react';
import { Text } from 'react-native';

import { BottomPanel } from './bottom-panel';

// A sheet that does each step only when told to, as the real one takes its time.
const mockSheet = {
  present: jest.fn(),
  dismiss: jest.fn(),
  onAnimate: jest.fn<void, [from: number, to: number]>(),
  onChange: jest.fn<void, [index: number]>(),
  onDismiss: jest.fn<void, []>(),
};
jest.mock('@gorhom/bottom-sheet', () => {
  const { useImperativeHandle } = jest.requireActual<typeof React>('react');
  return {
    BottomSheetModal: ({
      ref,
      onAnimate,
      onChange,
      onDismiss,
    }: {
      ref: React.Ref<unknown>;
      onAnimate: typeof mockSheet.onAnimate;
      onChange: typeof mockSheet.onChange;
      onDismiss: typeof mockSheet.onDismiss;
      children: React.ReactNode;
    }) => {
      mockSheet.onAnimate = onAnimate;
      mockSheet.onChange = onChange;
      mockSheet.onDismiss = onDismiss;
      useImperativeHandle(ref, () => ({
        present: mockSheet.present,
        dismiss: mockSheet.dismiss,
      }));
      return null;
    },
    BottomSheetBackdrop: () => null,
    BottomSheetScrollView: () => null,
  };
});

beforeEach(() => {
  jest.useFakeTimers();
  mockSheet.present.mockClear();
  mockSheet.dismiss.mockClear();
});
afterEach(() => jest.useRealTimers());

const onOpenChange = jest.fn();
const panel = (open: boolean) => (
  <BottomPanel open={open} onOpenChange={onOpenChange}>
    <Text>Body</Text>
  </BottomPanel>
);

/** Closes it when it is told to. */
function Caller() {
  const [open, setOpen] = useState(true);
  return (
    <BottomPanel
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        setOpen(next);
      }}
    >
      <Text>Body</Text>
    </BottomPanel>
  );
}

const step = (run: () => void) =>
  act(() => {
    run();
    jest.advanceTimersByTime(50);
  });
const comesUp = () => step(() => mockSheet.onAnimate(-1, 0));
const isGone = () => step(() => mockSheet.onDismiss());

test('closed before it came up, it leaves as soon as it can', async () => {
  const view = await render(panel(true));
  await view.rerender(panel(false));
  expect(mockSheet.dismiss).not.toHaveBeenCalled();

  await comesUp();

  expect(mockSheet.dismiss).toHaveBeenCalledTimes(1);
});

test('opened again while it was leaving, it comes back', async () => {
  onOpenChange.mockClear();
  const view = await render(panel(true));
  await comesUp();
  await view.rerender(panel(false));
  expect(mockSheet.dismiss).toHaveBeenCalledTimes(1);
  await view.rerender(panel(true));
  expect(mockSheet.present).toHaveBeenCalledTimes(1);

  await isGone();

  expect(mockSheet.present).toHaveBeenCalledTimes(2);
  expect(onOpenChange).not.toHaveBeenCalled();
});

test('swiped away, it tells its caller', async () => {
  onOpenChange.mockClear();
  await render(<Caller />);
  await comesUp();

  await isGone();

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(mockSheet.present).toHaveBeenCalledTimes(1);
});

test('swiped away while its caller keeps it open, it comes back', async () => {
  onOpenChange.mockClear();
  await render(panel(true));
  await comesUp();

  await isGone();

  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(mockSheet.present).toHaveBeenCalledTimes(2);
});

// Under reduce motion the real sheet is in place before it can report a move:
// all it says is that its index changed.
test('a sheet that only reports the change of its index can still be closed', async () => {
  const view = await render(panel(true));
  await step(() => mockSheet.onChange(0));

  await view.rerender(panel(false));
  await act(() => jest.advanceTimersByTime(500));

  expect(mockSheet.dismiss).toHaveBeenCalledTimes(1);
});

test('and so can one under reduce motion', async () => {
  jest.spyOn(require('react-native-reanimated'), 'useReducedMotion').mockReturnValue(true);
  const view = await render(panel(true));
  await step(() => mockSheet.onChange(0));

  await view.rerender(panel(false));
  await act(() => jest.advanceTimersByTime(500));

  expect(mockSheet.dismiss).toHaveBeenCalledTimes(1);
});
