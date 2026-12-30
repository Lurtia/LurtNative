import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { fireGestureHandler, getByGestureTestId } from 'react-native-gesture-handler/jest-utils';

import { BarChart } from './bar-chart';
import { LineChart } from './line-chart';
import { pair, path } from './path';
import { axis } from './scale';
import { ScatterChart } from './scatter-chart';

const data = [
  { label: 'Oct', title: 'October', values: { a: 10, b: 4 } },
  { label: 'Nov', title: 'November', values: { a: 20, b: 8 } },
];
const one = [{ key: 'a', name: 'Visits' }];
const two = [...one, { key: 'b', name: 'Signups' }];

const wrapper = GestureHandlerRootView;

async function measure(width = 320) {
  await fireEvent(screen.getByTestId('chart-plot'), 'layout', {
    nativeEvent: { layout: { width, height: 240 } },
  });
}
const act_ = (name: string) =>
  fireEvent(screen.getByTestId('chart-plot'), 'accessibilityAction', {
    nativeEvent: { actionName: name },
  });
const value = () => screen.getByTestId('chart-plot').props.accessibilityValue.text;

test('keeps round ticks around the values', () => {
  expect(axis([3, 17]).ticks).toEqual([0, 5, 10, 15, 20]);
  expect(axis([]).ticks).toEqual([0, 1, 2, 3, 4]);
  expect(axis([-6, 14]).min).toBeLessThanOrEqual(-6);
});

test('draws a line through its points and breaks it at a gap', () => {
  const point = (key: string, x: number, move = false) => ({ key, x, y: x, move });
  const points = [point('a', 0, true), point('b', 1), point('c', 2, true)];
  expect(path(points)).toBe('M 0 0 L 1 1 M 2 2');
  expect(path(points.slice(0, 2), 9)).toBe('M 0 9 L 0 0 L 1 1 L 1 9 Z');
  // A point that joins comes out of its neighbour.
  expect(pair([points[0]!], points.slice(0, 2), 9)[1]!.from).toMatchObject({ x: 0, y: 0 });
});

test('is read by a screen reader point by point', async () => {
  const onActiveIndexChange = jest.fn();
  await render(
    <BarChart
      aria-label="Visits"
      data={data}
      series={one}
      onActiveIndexChange={onActiveIndexChange}
    />,
    { wrapper },
  );
  const plot = screen.getByRole('adjustable', { name: 'Visits' });
  expect(plot.props.accessibilityValue).toEqual({ text: 'October: 10' });

  // The first step shows the point it reads, the next one moves on.
  await act_('increment');
  expect(onActiveIndexChange).toHaveBeenLastCalledWith(0);
  await act_('increment');
  expect(value()).toBe('November: 20');
  await act_('decrement');
  expect(value()).toBe('October: 10');
});

test('draws a bar for each value once it has a width', async () => {
  await render(<BarChart data={data} series={two} />, { wrapper });
  expect(screen.queryAllByTestId('chart-bar', { includeHiddenElements: true })).toHaveLength(0);

  await measure();

  expect(screen.getAllByTestId('chart-bar', { includeHiddenElements: true })).toHaveLength(4);
  expect(value()).toBe('October: Visits 10, Signups 4');
  expect(screen.getByLabelText('Legend')).toBeOnTheScreen();
});

test('needs no legend for one series', async () => {
  await render(<BarChart data={data} series={one} />, { wrapper });
  expect(screen.queryByLabelText('Legend')).not.toBeOnTheScreen();
});

test('says that there is nothing to draw', async () => {
  await render(<BarChart aria-label="Visits" data={[]} series={one} />, { wrapper });
  expect(screen.getByText('No data')).toBeOnTheScreen();
  expect(screen.getByLabelText('Visits: No data')).toBeOnTheScreen();
  expect(screen.queryByRole('adjustable')).not.toBeOnTheScreen();
});

test('picks a category by a tap, with its value in the tooltip', async () => {
  const onSelect = jest.fn();
  await render(<BarChart data={data} series={one} onSelect={onSelect} />, { wrapper });
  await measure();

  await act(() => {
    fireGestureHandler(getByGestureTestId('chart-tap'), [{ x: 300, y: 100 }]);
  });

  expect(onSelect).toHaveBeenCalledWith(data[1], 1, one[0]);
  expect(value()).toBe('November: 20');
});

test('lets a screen reader activate one series of a category', async () => {
  const onSelect = jest.fn();
  await render(<BarChart data={data} series={two} onSelect={onSelect} />, { wrapper });
  await measure();

  await act_('select:b');
  expect(onSelect).toHaveBeenLastCalledWith(data[0], 0, two[1]);
  await act_('activate');
  expect(onSelect).toHaveBeenLastCalledWith(data[0], 0, undefined);
});

test('starts a line chart where progress ended, and names its references', async () => {
  await render(
    <LineChart
      aria-label="Progress"
      data={[
        { label: '1', values: { done: 1, plan: 1 } },
        { label: '2', values: { done: 2, plan: 2 } },
        { label: '3', values: { done: null, plan: 3 } },
      ]}
      series={[
        { key: 'done', name: 'Done', area: true },
        { key: 'plan', name: 'Plan', dashed: true },
      ]}
      references={[{ value: 3, label: 'Goal' }]}
    />,
    { wrapper },
  );
  await measure();

  expect(screen.getByRole('adjustable', { name: 'Progress. Goal: 3' })).toBeOnTheScreen();
  expect(value()).toBe('2: Done 2, Plan 2');
  expect(screen.getByTestId('chart-line-plan', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.getByTestId('chart-area-done', { includeHiddenElements: true })).toBeTruthy();
});

test('walks the dots of a scatter chart from left to right', async () => {
  const onSelect = jest.fn();
  const points = [
    { key: 'b', label: 'Second', x: 5, y: 2 },
    { key: 'a', label: 'First', x: 1, y: 8 },
  ];
  await render(<ScatterChart points={points} xLabel="Size" yLabel="Days" onSelect={onSelect} />, {
    wrapper,
  });
  await measure();

  expect(value()).toBe('First: Size 1, Days 8');
  await act_('activate');
  expect(onSelect).toHaveBeenLastCalledWith(points[1], 1);
});
