import { act, render, screen } from '@testing-library/react-native';
import type * as React from 'react';
import { GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { Drawer, DrawerContent } from './drawer';

// The library's mock forgets shared values at each render. These stay, and a
// spring arrives at once, as it does in the mock.
jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual<object>('react-native-reanimated/mock');
  const { useState } = jest.requireActual<typeof React>('react');
  return {
    ...mock,
    useSharedValue: (first: unknown) =>
      useState(() => {
        let held = first;
        return {
          get value() {
            return held;
          },
          set value(next) {
            held = next;
          },
          get: () => held,
          set: (next: unknown) => {
            held = next;
          },
        };
      })[0],
  };
});

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

/** The animated style of the box that moves the panel. */
function moved() {
  let node = screen.getByTestId('drawer').parent;
  while (node) {
    const found = [node.props.style].flat(9).find((entry) => entry && 'transform' in entry);
    if (found) return found as { transform: [{ translateX: number }] };
    node = node.parent;
  }
  throw new Error('Nothing moves the drawer');
}

const swipeOut = () =>
  act(async () => {
    fireGestureHandler(getByGestureTestId('drawer-swipe'), [
      { state: State.BEGAN },
      { state: State.ACTIVE, translationX: 100, translationY: 0 },
      // The first of an active gesture only starts it.
      { state: State.ACTIVE, translationX: 200, translationY: 0 },
      { state: State.END, translationX: 200, translationY: 0, velocityX: 900, velocityY: 0 },
    ]);
    jest.advanceTimersByTime(1000);
  });

test('comes back when its caller keeps it open after a swipe', async () => {
  const onOpenChange = jest.fn();
  // A new element each time, so that it renders and its styles are read again.
  const drawer = () => (
    <Drawer open onOpenChange={onOpenChange}>
      <DrawerContent title="Form">{null}</DrawerContent>
    </Drawer>
  );
  const view = await render(drawer(), { wrapper: GestureHandlerRootView });
  await act(async () => jest.advanceTimersByTime(500));

  await swipeOut();
  await view.rerender(drawer());

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(moved().transform[0].translateX).toBe(0);
});
