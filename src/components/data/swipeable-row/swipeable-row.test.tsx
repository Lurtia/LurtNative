import { fireEvent, render as draw, screen } from '@testing-library/react-native';
import { type ReactElement } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { ListItem } from '../list';
import { SwipeableRow } from './swipeable-row';

const render = (ui: ReactElement) => draw(ui, { wrapper: GestureHandlerRootView });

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
