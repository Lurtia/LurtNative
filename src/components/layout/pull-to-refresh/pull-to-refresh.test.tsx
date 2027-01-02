import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type ComponentRef } from 'react';
import { AccessibilityInfo, Platform, ScrollView, Text } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { judgePull, pullDistance, threshold } from './pull';
import { PullToRefresh } from './pull-to-refresh';

const list = () => screen.getByTestId('list').props;
const control = () => list().refreshControl.props;
const spinner = () => screen.queryByTestId('pull-spinner', { includeHiddenElements: true });

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('shows the spinner until the refresh is done, and says so', async () => {
  let finish = () => {};
  const onRefresh = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  await render(
    <PullToRefresh onRefresh={onRefresh}>
      <ScrollView testID="list">
        <Text>Row</Text>
      </ScrollView>
    </PullToRefresh>,
  );
  expect(control().refreshing).toBe(false);
  expect(spinner()).toBeNull();

  await act(() => control().onRefresh());
  expect(onRefresh).toHaveBeenCalled();
  expect(control().refreshing).toBe(true);
  expect(spinner()).not.toBeNull();
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith('Refreshing');

  await act(async () => {
    finish();
    await jest.advanceTimersByTimeAsync(1000);
  });
  expect(control().refreshing).toBe(false);
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith('Updated');
});

test('leaves the spinner of the platform out of sight', async () => {
  await render(
    <PullToRefresh onRefresh={() => {}}>
      <ScrollView testID="list" />
    </PullToRefresh>,
  );
  expect(control().tintColor).toBe('#ffffff00');
});

test('follows its caller', async () => {
  const view = (refreshing: boolean) => (
    <PullToRefresh refreshing={refreshing} onRefresh={() => {}}>
      <ScrollView testID="list" />
    </PullToRefresh>
  );
  const rendered = await render(view(false));
  await act(() => control().onRefresh());
  expect(control().refreshing).toBe(false);
  await rendered.rerender(view(true));
  expect(control().refreshing).toBe(true);
});

test('cannot be pulled while disabled', async () => {
  await render(
    <PullToRefresh disabled onRefresh={() => {}}>
      <ScrollView testID="list" />
    </PullToRefresh>,
  );
  expect(list().refreshControl).toBeUndefined();
});

test('keeps the ref of the list', async () => {
  const ref = createRef<ComponentRef<typeof ScrollView>>();
  await render(
    <PullToRefresh onRefresh={() => {}}>
      <ScrollView ref={ref} testID="list" />
    </PullToRefresh>,
  );
  expect(ref.current).not.toBeNull();
});

describe('on Android', () => {
  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  // The release reaches JavaScript a tick later, which the async `act` waits for.
  const drag = (distance: number) =>
    act(async () => {
      fireGestureHandler(getByGestureTestId('pull'), [
        { translationY: 0 },
        { translationY: distance },
        { translationY: distance },
        { translationY: distance },
      ]);
      await jest.advanceTimersByTimeAsync(0);
    });

  async function setUp(disabled = false) {
    const onRefresh = jest.fn(() => new Promise<void>(() => {}));
    await render(
      <GestureHandlerRootView>
        <PullToRefresh disabled={disabled} onRefresh={onRefresh}>
          <ScrollView testID="list" />
        </PullToRefresh>
      </GestureHandlerRootView>,
    );
    return onRefresh;
  }

  test('refreshes on a release far enough down, with the spinner of the library', async () => {
    const onRefresh = await setUp();
    expect(list().refreshControl).toBeUndefined();

    await drag(threshold * 2);

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(spinner()).not.toBeNull();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith('Refreshing');
  });

  test('goes back from a short pull', async () => {
    const onRefresh = await setUp();
    await drag(threshold);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  test('cannot be pulled while disabled', async () => {
    const onRefresh = await setUp(true);
    await drag(threshold * 2);
    expect(onRefresh).not.toHaveBeenCalled();
  });
});

test('takes only a pull down on a list at its top', () => {
  expect(judgePull(0, 2, 0)).toBe('wait');
  expect(judgePull(1, 10, 0)).toBe('pull');
  expect(judgePull(0, -10, 0)).toBe('leave');
  expect(judgePull(20, 10, 0)).toBe('leave');
  expect(judgePull(0, 10, 40)).toBe('leave');
});

test('goes half as far as the finger, and resists past the threshold', () => {
  expect(pullDistance(-20)).toBe(0);
  expect(pullDistance(threshold)).toBe(threshold / 2);
  expect(pullDistance(threshold * 2)).toBe(threshold);
  expect(pullDistance(threshold * 4)).toBeLessThan(threshold * 2);
  expect(pullDistance(10_000)).toBe(96);
});

test('gives TalkBack, which cannot pull, a button that refreshes', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
  const onRefresh = jest.fn();
  await render(
    <PullToRefresh onRefresh={onRefresh}>
      <ScrollView testID="list">
        <Text>Row</Text>
      </ScrollView>
    </PullToRefresh>,
    { wrapper: GestureHandlerRootView },
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Refresh' }));
  expect(onRefresh).toHaveBeenCalled();
});
