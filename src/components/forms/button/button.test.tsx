import { fireEvent, render, screen } from '@testing-library/react-native';
import { Plus } from 'lucide-react-native';

import { Button } from './button';
import { IconButton } from './icon-button';

test('is a button named by its text, and runs on press', async () => {
  const onPress = jest.fn();
  await render(<Button onPress={onPress}>Save</Button>);

  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(onPress).toHaveBeenCalledTimes(1);
});

test('draws a label put together from parts as one text', async () => {
  const count = 3;
  await render(<Button>Save {count} files</Button>);

  expect(screen.getByText('Save 3 files')).toBeOnTheScreen();
});

test('ignores presses while disabled', async () => {
  const onPress = jest.fn();
  await render(
    <Button disabled onPress={onPress}>
      Save
    </Button>,
  );

  const button = screen.getByRole('button', { name: 'Save' });
  await fireEvent.press(button);

  expect(button).toBeDisabled();
  expect(onPress).not.toHaveBeenCalled();
});

test('is busy and shows a spinner while loading', async () => {
  const onPress = jest.fn();
  await render(
    <Button loading leadingIcon={<Plus />} onPress={onPress}>
      Save
    </Button>,
  );

  const button = screen.getByRole('button', { name: 'Save' });
  await fireEvent.press(button);

  expect(button).toBeBusy();
  expect(screen.getByTestId('spinner', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(onPress).not.toHaveBeenCalled();
});

test('takes the classes of its variant and size, and its own win', async () => {
  await render(
    <Button variant="danger" size="lg" className="rounded-md">
      Delete
    </Button>,
  );

  const { className } = screen.getByRole('button').props;
  expect(className).toContain('bg-danger');
  expect(className).toContain('rounded-md');
  expect(className).not.toContain('rounded-control-lg');
});

test('an icon button is named by its label', async () => {
  await render(
    <IconButton aria-label="Add">
      <Plus />
    </IconButton>,
  );

  expect(screen.getByRole('button', { name: 'Add' })).toBeOnTheScreen();
});

const spinner = () => screen.queryByTestId('spinner', { includeHiddenElements: true });
const slots = () => screen.queryAllByTestId('button-slot', { includeHiddenElements: true });

test.each(['2xs', 'xs', 'sm', 'md', 'lg'] as const)(
  'opens a place for the spinner at size %s, and closes it after',
  async (size) => {
    const view = await render(<Button size={size}>Save</Button>);
    expect(slots()).toHaveLength(0);

    await view.rerender(
      <Button size={size} loading>
        Save
      </Button>,
    );
    expect(spinner()).toBeOnTheScreen();
    expect(slots()).toHaveLength(1);

    await view.rerender(<Button size={size}>Save</Button>);
    expect(spinner()).not.toBeOnTheScreen();
    expect(slots()).toHaveLength(0);
  },
);

test('keeps the place of the left icon while the spinner takes its turn', async () => {
  const view = await render(<Button leadingIcon={<Plus testID="plus" />}>New</Button>);
  const plus = () => screen.queryByTestId('plus', { includeHiddenElements: true });

  await view.rerender(
    <Button leadingIcon={<Plus testID="plus" />} loading>
      New
    </Button>,
  );
  expect(slots()).toHaveLength(1);
  expect(plus()).not.toBeOnTheScreen();

  await view.rerender(<Button leadingIcon={<Plus testID="plus" />}>New</Button>);
  expect(plus()).toBeOnTheScreen();
  expect(spinner()).not.toBeOnTheScreen();
});

test('an icon button swaps its icon for the spinner and back', async () => {
  const button = (loading: boolean) => (
    <IconButton aria-label="Add" loading={loading}>
      <Plus testID="plus" />
    </IconButton>
  );
  const view = await render(button(false));

  await view.rerender(button(true));
  expect(spinner()).toBeOnTheScreen();
  expect(screen.queryByTestId('plus', { includeHiddenElements: true })).not.toBeOnTheScreen();

  await view.rerender(button(false));
  expect(spinner()).not.toBeOnTheScreen();
  expect(screen.getByTestId('plus', { includeHiddenElements: true })).toBeOnTheScreen();
});

test.each([
  ['button', <Button style={({ pressed }) => ({ marginTop: pressed ? 2 : 1 })}>Save</Button>],
  [
    'icon button',
    <IconButton aria-label="Save" style={({ pressed }) => ({ marginTop: pressed ? 2 : 1 })}>
      <Plus />
    </IconButton>,
  ],
])('a %s takes a style that depends on the press', async (_name, button) => {
  await render(button);
  expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({ marginTop: 1 });

  await fireEvent(screen.getByRole('button', { name: 'Save' }), 'pressIn');

  expect(screen.getByRole('button', { name: 'Save' })).toHaveStyle({ marginTop: 2 });
});
