import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { orderAt } from './order';
import { SortableItem } from './sortable-item';
import { SortableList, type SortableListProps } from './sortable-list';

const list = (props: Partial<SortableListProps> = {}, names = ['Design', 'Build', 'Ship']) => (
  <SortableList aria-label="Tasks" {...props}>
    {names.map((name) => (
      <SortableItem key={name} value={name}>
        {name}
      </SortableItem>
    ))}
  </SortableList>
);
const draw = (element: React.ReactElement) => render(element, { wrapper: GestureHandlerRootView });

const act_ = (name: string, action: string) =>
  fireEvent(screen.getByRole('button', { name: `Reorder ${name}` }), 'accessibilityAction', {
    nativeEvent: { actionName: action },
  });

const handles = () =>
  screen.getAllByRole('button').map((handle) => handle.props.accessibilityLabel);

afterEach(() => jest.useRealTimers());

test('moves an item with the actions of its handle and says where it went', async () => {
  const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const onValueChange = jest.fn();
  await draw(list({ onValueChange }));

  await act_('Design', 'down');

  expect(onValueChange).toHaveBeenCalledWith(['Build', 'Design', 'Ship'], {
    value: 'Design',
    from: 0,
    to: 1,
  });
  expect(handles()).toEqual(['Reorder Build', 'Reorder Design', 'Reorder Ship']);
  expect(say).toHaveBeenLastCalledWith('Design moved to position 2 of 3.');
});

test('keeps a controlled order until it is given another', async () => {
  const onValueChange = jest.fn();
  await draw(list({ value: ['Design', 'Build', 'Ship'], onValueChange }));

  await act_('Ship', 'up');

  expect(onValueChange).toHaveBeenCalled();
  expect(handles()).toEqual(['Reorder Design', 'Reorder Build', 'Reorder Ship']);
});

test('takes in an item and takes one away', async () => {
  jest.useFakeTimers();
  const { rerender } = await draw(list());

  await rerender(list({}, ['Design', 'Build', 'Ship', 'Plan']));
  expect(handles()).toHaveLength(4);

  await rerender(list({}, ['Design', 'Ship', 'Plan']));
  await act(async () => jest.advanceTimersByTime(300));

  expect(screen.queryByText('Build')).toBeNull();
});

test('changes places when the held row passes the middle of another', () => {
  const heights = { a: 60, b: 100, c: 60 };
  const order = ['a', 'b', 'c'];

  expect(orderAt(order, heights, 'a', 40, 2)).toBe(order);
  expect(orderAt(order, heights, 'a', 60, 2)).toEqual(['b', 'a', 'c']);
  expect(orderAt(['b', 'a', 'c'], heights, 'a', 60, 2)).toEqual(['b', 'a', 'c']);
  expect(orderAt(order, heights, 'c', 0, 2)).toEqual(['c', 'a', 'b']);
});
