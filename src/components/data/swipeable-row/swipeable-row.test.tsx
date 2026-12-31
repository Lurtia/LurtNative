import { act, fireEvent, render as draw, screen } from '@testing-library/react-native';
import { type ReactElement } from 'react';
import { Pressable } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { ListItem } from '../list';
import { SwipeableRow } from './swipeable-row';

const render = (ui: ReactElement) => draw(ui, { wrapper: GestureHandlerRootView });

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

afterEach(() => jest.useRealTimers());

test('offers its actions to a screen reader on the row', async () => {
  const flag = jest.fn();
  const remove = jest.fn();
  await render(
    <SwipeableRow
      leadingActions={[{ label: 'Flag', onPress: flag }]}
      trailingActions={[{ label: 'Delete', destructive: true, onPress: remove }]}
    >
      <ListItem title="Mail" onPress={() => {}} />
    </SwipeableRow>,
  );

  const row = screen.getByRole('button', { name: 'Mail' });
  expect(row.props.accessibilityActions).toEqual([
    { name: 'Flag', label: 'Flag' },
    { name: 'Delete', label: 'Delete' },
  ]);
  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'Flag' } });
  await fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'Delete' } });

  expect(flag).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalledTimes(1);
});

test('keeps its action buttons out of the way until it is swiped', async () => {
  await render(
    <SwipeableRow trailingActions={[{ label: 'Delete', onPress: () => {} }]}>
      <ListItem title="Mail" />
    </SwipeableRow>,
  );

  expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeOnTheScreen();
});

test('gives a disabled row no actions', async () => {
  await render(
    <SwipeableRow disabled trailingActions={[{ label: 'Delete', onPress: () => {} }]}>
      <ListItem title="Mail" onPress={() => {}} />
    </SwipeableRow>,
  );

  expect(screen.getByRole('button', { name: 'Mail' }).props.accessibilityActions).toBeUndefined();
});

const ask = (name: string, action: string) =>
  fireEvent(screen.getByRole('button', { name }), 'accessibilityAction', {
    nativeEvent: { actionName: action },
  });

test('runs a destructive action once while the row is on its way out', async () => {
  jest.useFakeTimers();
  const remove = jest.fn();
  await render(
    <SwipeableRow trailingActions={[{ label: 'Delete', destructive: true, onPress: remove }]}>
      <ListItem title="Mail" onPress={() => {}} />
    </SwipeableRow>,
  );

  await ask('Mail', 'Delete');
  await ask('Mail', 'Delete');
  expect(remove).toHaveBeenCalledTimes(1);

  // Still there, so whoever was asked has kept it: it can be asked again.
  await act(async () => jest.advanceTimersByTime(800));
  await ask('Mail', 'Delete');
  expect(remove).toHaveBeenCalledTimes(2);
});

test('keeps the accessibility actions the row already has', async () => {
  const archive = jest.fn();
  const own = jest.fn();
  await render(
    <SwipeableRow trailingActions={[{ label: 'Delete', onPress: archive }]}>
      <Pressable
        accessibilityRole="button"
        aria-label="Mail"
        accessibilityActions={[{ name: 'snooze', label: 'Snooze' }]}
        onAccessibilityAction={(event) => own(event.nativeEvent.actionName)}
      />
    </SwipeableRow>,
  );

  const row = screen.getByRole('button', { name: 'Mail' });
  expect(row.props.accessibilityActions).toEqual([
    { name: 'snooze', label: 'Snooze' },
    { name: 'Delete', label: 'Delete' },
  ]);
  await ask('Mail', 'snooze');
  await ask('Mail', 'Delete');

  expect(own).toHaveBeenCalledTimes(1);
  expect(own).toHaveBeenCalledWith('snooze');
  expect(archive).toHaveBeenCalledTimes(1);
});

test('closes an open row when another one is touched', async () => {
  const opened = jest.fn();
  const row = (name: string, onOpenChange?: (side: string | null) => void) => (
    <SwipeableRow
      testID={name}
      fullSwipe={false}
      onOpenChange={onOpenChange}
      trailingActions={[{ label: 'Delete', onPress: () => {} }]}
    >
      <ListItem title={name} />
    </SwipeableRow>
  );
  await render(
    <>
      {row('first', opened)}
      {row('second')}
    </>,
  );
  await act(async () =>
    fireGestureHandler(getByGestureTestId('first-pan'), [
      { translationX: -10 },
      { translationX: -76, velocityX: -400 },
    ]),
  );
  expect(opened).toHaveBeenLastCalledWith('trailing');

  await fireEvent(screen.getByTestId('first'), 'touchStart');
  expect(opened).toHaveBeenLastCalledWith('trailing');

  await fireEvent(screen.getByTestId('second'), 'touchStart');
  expect(opened).toHaveBeenLastCalledWith(null);
});

test('makes a row that is not pressed an element that holds its actions', async () => {
  await render(
    <SwipeableRow trailingActions={[{ label: 'Archive', onPress: () => {} }]}>
      <ListItem title="Mail" testID="row" />
    </SwipeableRow>,
  );
  expect(screen.getByTestId('row')).toHaveProp('accessible', true);
});
