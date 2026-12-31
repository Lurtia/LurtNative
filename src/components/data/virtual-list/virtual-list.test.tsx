import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type Ref } from 'react';
import { FlatList, Pressable, Text } from 'react-native';

import { VirtualList, type VirtualListActions } from './virtual-list';

const items = Array.from({ length: 1000 }, (_, index) => `Item ${index + 1}`);
const list = (
  shown: readonly string[],
  onAction?: (item: string, index: number) => void,
  actions?: Ref<VirtualListActions>,
) => (
  <VirtualList
    actionsRef={actions}
    itemSize={48}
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

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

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

test('scrolls to a row nearby, and fades over to one far away', async () => {
  jest.useFakeTimers();
  const scroll = jest.spyOn(FlatList.prototype, 'scrollToIndex').mockImplementation(() => {});
  const actions = createRef<VirtualListActions>();
  await render(list(items, undefined, actions));

  await act(async () => actions.current!.scrollToIndex(20));
  expect(scroll).toHaveBeenLastCalledWith(expect.objectContaining({ index: 20, animated: true }));

  scroll.mockClear();
  await act(async () => actions.current!.scrollToIndex(899));
  // Not before the list is out of sight.
  expect(scroll).not.toHaveBeenCalled();
  await act(async () => jest.advanceTimersByTime(200));
  expect(scroll).toHaveBeenLastCalledWith(expect.objectContaining({ index: 899, animated: false }));
});

test('fades a list in another order over, rather than swapping it in place', async () => {
  jest.useFakeTimers();
  const { rerender } = await render(list(items));

  // One row moved: the list stays and its rows move.
  await rerender(list([items[1]!, items[0]!, ...items.slice(2)]));
  expect(screen.getByText('Item 1')).toBeOnTheScreen();

  await rerender(list([...items].reverse()));
  // The old order stays while it fades out.
  expect(screen.queryByText('Item 1000')).toBeNull();
  await act(async () => jest.advanceTimersByTime(200));
  expect(screen.getByText('Item 1000')).toBeOnTheScreen();
  expect(screen.queryByText('Item 1')).toBeNull();
});

test('keeps the list it shows when another is taken back before the swap', async () => {
  jest.useFakeTimers();
  const { rerender } = await render(list(items));

  await rerender(list([...items].reverse()));
  await rerender(list(items));
  await act(async () => jest.advanceTimersByTime(200));

  expect(screen.getByText('Item 1')).toBeOnTheScreen();
  expect(screen.queryByText('Item 1000')).toBeNull();
});

test('keeps a list that a page is added to, and fades over to another', async () => {
  jest.useFakeTimers();
  const page = (from: number, count: number) =>
    Array.from({ length: count }, (_, index) => `Row ${from + index}`);
  const { rerender } = await render(list(page(1, 8)));

  await rerender(list(page(1, 28)));
  // Already there, with no fade to wait for.
  expect(screen.getByText('Row 9', { includeHiddenElements: true })).toBeOnTheScreen();

  await rerender(list(page(100, 28)));
  expect(screen.queryByText('Row 100', { includeHiddenElements: true })).toBeNull();
  await act(async () => jest.advanceTimersByTime(600));
  expect(screen.getByText('Row 100', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('lets the header scroll away when it is not sticky', async () => {
  const draw = (stickyHeader: boolean) => (
    <VirtualList
      testID="list"
      items={['A']}
      getKey={(item) => item}
      header={<Text>Title</Text>}
      stickyHeader={stickyHeader}
      renderItem={(item) => <Text>{item}</Text>}
    />
  );
  const { rerender } = await render(draw(true));
  expect(screen.getByTestId('list').props.stickyHeaderIndices).toEqual([0]);
  await rerender(draw(false));
  expect(screen.getByTestId('list').props.stickyHeaderIndices).toEqual([]);
  expect(screen.getByText('Title')).toBeOnTheScreen();
});
