import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { VirtualList } from './virtual-list';

const items = Array.from({ length: 1000 }, (_, index) => `Item ${index + 1}`);
const list = (shown: readonly string[], onAction?: (item: string, index: number) => void) => (
  <VirtualList
    aria-label="Items"
    items={shown}
    getKey={(item) => item}
    {...(onAction && { onAction })}
    empty={<Text>Nothing here</Text>}
    renderItem={(item, row) => (
      <Pressable accessibilityRole="button" {...row}>
        <Text>{item}</Text>
      </Pressable>
    )}
  />
);

afterEach(() => jest.useRealTimers());

test('draws only the first rows of a long list and reports a press', async () => {
  const onAction = jest.fn();
  await render(list(items, onAction));

  expect(screen.getByText('Item 1')).toBeOnTheScreen();
  expect(screen.queryByText('Item 900')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Item 2' }));
  expect(onAction).toHaveBeenCalledWith('Item 2', 1);
});

test('takes a removed row away and says when nothing is left', async () => {
  jest.useFakeTimers();
  const { rerender } = await render(list(['A', 'B']));

  await rerender(list(['B']));
  await act(async () => jest.advanceTimersByTime(600));
  expect(screen.queryByText('A')).toBeNull();

  await rerender(list([]));
  await act(async () => jest.advanceTimersByTime(600));
  expect(screen.getByText('Nothing here')).toBeOnTheScreen();
});
