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
    <Button loading leftIcon={<Plus />} onPress={onPress}>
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
