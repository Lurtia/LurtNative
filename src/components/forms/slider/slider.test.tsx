import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { Slider } from './slider';
import { moved, nearest, snap } from './slider-math';

const draw = (slider: ReactElement) => render(slider, { wrapper: GestureHandlerRootView });
const thumb = (name: string) => screen.getByRole('adjustable', { name });
const layout = () =>
  fireEvent(screen.getByTestId('slider-track'), 'layout', {
    nativeEvent: { layout: { width: 220, height: 44 } },
  });
const adjust = (name: string, actionName: 'increment' | 'decrement') =>
  fireEvent(thumb(name), 'accessibilityAction', { nativeEvent: { actionName } });

test('snaps to its steps and keeps thumbs in order', () => {
  expect(snap(0.26, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
  expect(snap(104, { min: 0, max: 100, step: 5 })).toBe(100);
  expect(nearest([20, 80], 30)).toBe(0);
  expect(nearest([50, 50], 60)).toBe(1);
  expect(moved([20, 80], 0, 90)).toEqual([80, 80]);
});

test('steps with the adjust actions of a screen reader', async () => {
  const onValueCommitted = jest.fn();
  await draw(
    <Slider label="Volume" defaultValue={40} step={10} onValueCommitted={onValueCommitted} />,
  );

  await adjust('Volume', 'increment');

  expect(thumb('Volume')).toHaveAccessibilityValue({ now: 50, text: '50' });
  expect(onValueCommitted).toHaveBeenCalledWith(50);
});

test('names the two thumbs of a range and writes both values', async () => {
  await draw(
    <Slider
      label="Price"
      showValue
      defaultValue={[20, 80] as number[]}
      formatValue={(value) => `€${value}`}
    />,
  );

  expect(thumb('Price, Minimum')).toBeOnTheScreen();
  await adjust('Price, Maximum', 'decrement');

  expect(screen.getByText('€20 – €79', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('jumps to a tap on the track', async () => {
  const onValueCommitted = jest.fn();
  await draw(<Slider aria-label="Volume" onValueCommitted={onValueCommitted} />);
  await layout();

  await act(async () => fireGestureHandler(getByGestureTestId('slider-tap'), [{ x: 110 }]));

  expect(onValueCommitted).toHaveBeenCalledWith(50);
  expect(thumb('Volume')).toHaveAccessibilityValue({ now: 50 });
});

test('does not move while disabled', async () => {
  const onValueChange = jest.fn();
  await draw(<Slider aria-label="Volume" disabled onValueChange={onValueChange} />);

  await adjust('Volume', 'increment');

  expect(onValueChange).not.toHaveBeenCalled();
});

test.each([
  [0, 110, [0, 50]],
  [100, 110, [50, 100]],
  [50, 180, [50, 85]],
  [50, 30, [10, 50]],
])('parts thumbs stacked at %i the way the finger drags', async (at, x, expected) => {
  const onValueCommitted = jest.fn();
  await draw(
    <Slider
      aria-label="Price"
      defaultValue={[at, at] as number[]}
      onValueCommitted={onValueCommitted}
    />,
  );
  await layout();

  // Down on the thumbs, then across.
  const from = 10 + at * 2;
  await act(async () =>
    fireGestureHandler(getByGestureTestId('slider-pan'), [
      { x: from, translationX: 0 },
      { x, translationX: x - from },
    ]),
  );

  expect(onValueCommitted).toHaveBeenCalledWith(expected);
});
