import { fireEvent, render, screen } from '@testing-library/react-native';
import { useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FilterBar, type FilterBarProps, type FilterField } from './filter-bar';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const windowOf = (width: number) =>
  jest.mocked(useWindowDimensions).mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });

beforeEach(() => windowOf(390));

const fields: FilterField[] = [
  {
    id: 'status',
    label: 'Status',
    options: [
      { value: 'todo', label: 'Todo' },
      { value: 'progress', label: 'In progress' },
      { value: 'done', label: 'Done', count: 3 },
    ],
  },
  {
    id: 'due',
    label: 'Due date',
    multiple: false,
    options: [{ value: 'week', label: 'This week' }],
  },
];

const draw = (props: Partial<FilterBarProps> = {}) =>
  render(<FilterBar fields={fields} {...props} />, { wrapper: GestureHandlerRootView });

test('sets options from the panel of a chip and says them on it', async () => {
  const onValueChange = jest.fn();
  await draw({ onValueChange });

  await fireEvent.press(screen.getByRole('button', { name: 'Status' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Done, 3' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Todo' }));

  expect(onValueChange).toHaveBeenLastCalledWith({ status: ['done', 'todo'] }, 'status');
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(screen.getByRole('button', { name: 'Status Todo, Done' })).toBeOnTheScreen();
});

test('removes one filter with its X and all with "Clear all"', async () => {
  const onValueChange = jest.fn();
  await draw({ defaultValue: { status: ['todo'], due: ['week'] }, onValueChange });

  await fireEvent.press(screen.getByRole('button', { name: 'Remove Status filter' }));
  expect(onValueChange).toHaveBeenLastCalledWith({ due: ['week'] }, 'status');

  await fireEvent.press(screen.getByRole('button', { name: 'Clear all' }));
  expect(onValueChange).toHaveBeenLastCalledWith({}, undefined);
  expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
});

test('lists every field in the panel', async () => {
  await draw();

  await fireEvent.press(screen.getByRole('button', { name: 'Filters' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'This week' }));

  expect(screen.getByRole('checkbox', { name: 'Todo' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
  expect(screen.getByRole('button', { name: 'Filters 1' })).toBeOnTheScreen();
});

test('changes nothing while disabled', async () => {
  await draw({ disabled: true, defaultValue: { status: ['todo'] } });

  expect(screen.getByRole('button', { name: 'Status Todo' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
});

test('opens the options in a menu on a tablet', async () => {
  windowOf(1024);
  const onValueChange = jest.fn();
  await draw({ onValueChange });

  await fireEvent.press(screen.getByRole('button', { name: 'Status' }));
  // The sheet of a phone has a button to close it.
  expect(screen.queryByRole('button', { name: 'Done' })).not.toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Done, 3' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Todo' }));
  expect(onValueChange).toHaveBeenLastCalledWith({ status: ['done', 'todo'] }, 'status');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Todo' }));
  expect(onValueChange).toHaveBeenLastCalledWith({ status: ['done'] }, 'status');
});

test('lists and clears every field in one menu on a tablet', async () => {
  windowOf(1024);
  const onValueChange = jest.fn();
  await draw({ onValueChange });

  await fireEvent.press(screen.getByRole('button', { name: 'Filters' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'This week' }));
  expect(onValueChange).toHaveBeenLastCalledWith({ due: ['week'] }, 'due');
  await fireEvent.press(screen.getByRole('menuitem', { name: 'Clear all' }));
  expect(onValueChange).toHaveBeenLastCalledWith({}, undefined);
});
