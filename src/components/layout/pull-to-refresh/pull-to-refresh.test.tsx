import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, ScrollView, Text } from 'react-native';

import { PullToRefresh } from './pull-to-refresh';

const control = () => screen.getByTestId('list').props.refreshControl.props;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
});

afterEach(() => jest.useRealTimers());

test('shows the indicator until the refresh is done, and says so', async () => {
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

  await act(() => control().onRefresh());
  expect(onRefresh).toHaveBeenCalled();
  expect(control().refreshing).toBe(true);
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith('Refreshing');

  await act(async () => {
    finish();
    await jest.advanceTimersByTimeAsync(1000);
  });
  expect(control().refreshing).toBe(false);
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith('Updated');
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
