import { act, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';
import * as Reanimated from 'react-native-reanimated';

import { SortableItem } from './sortable-item';
import { SortableList } from './sortable-list';

// Shared values last as long as the component, as they do on a device; the mock
// of the library makes new ones at each render.
jest.mock('react-native-reanimated', () => {
  const actual = require('react-native-reanimated/mock');
  const { useState } = require('react');
  return {
    ...actual,
    __esModule: true,
    default: actual.default,
    useSharedValue: (init: unknown) => useState(() => actual.useSharedValue(init))[0],
  };
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const list = (names: string[], props: object = {}) => (
  <SortableList aria-label="Tasks" {...props}>
    {names.map((name) => (
      <SortableItem key={name} value={name}>
        {name}
      </SortableItem>
    ))}
  </SortableList>
);
const draw = (element: React.ReactElement) => render(element, { wrapper: GestureHandlerRootView });

/** The opacity of the row around the item of that name. */
function opacityOf(name: string) {
  let node = screen.getByText(name, { includeHiddenElements: true }).parent;
  while (node) {
    const style = [node.props.style].flat(5).find((part) => part && 'zIndex' in part);
    if (style) return style.opacity;
    node = node.parent;
  }
}

test('shows an item again that is put back before it has gone', async () => {
  jest.useFakeTimers();
  const view = await draw(list(['Design', 'Build']));

  await view.rerender(list(['Design']));
  await act(async () => jest.advanceTimersByTime(50));
  await view.rerender(list(['Design', 'Build']));
  await act(async () => jest.advanceTimersByTime(1000));
  await view.rerender(list(['Design', 'Build']));

  expect(opacityOf('Build')).toBe(1);
});

test('watches frames only while an item is held', async () => {
  const setActive = jest.fn();
  const watch = jest
    .spyOn(Reanimated, 'useFrameCallback')
    .mockReturnValue({ setActive, isActive: false, callbackId: 1 });
  await draw(list(['Design', 'Build'], { scrollRef: { current: null } }));

  expect(watch).toHaveBeenLastCalledWith(expect.any(Function), false);
  expect(setActive).not.toHaveBeenCalled();

  await act(async () =>
    fireGestureHandler(getByGestureTestId('sortable-handle-Design'), [
      { translationY: 0, absoluteY: 100 },
      { translationY: 4, absoluteY: 104 },
    ]),
  );

  expect(setActive.mock.calls).toEqual([[true], [false]]);
});
