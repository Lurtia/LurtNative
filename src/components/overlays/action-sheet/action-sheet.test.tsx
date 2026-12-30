import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import {
  ActionSheet,
  ActionSheetContent,
  ActionSheetItem,
  ActionSheetTrigger,
} from './action-sheet';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function Example({
  onDelete,
  onOpenChange,
}: {
  onDelete?: () => void;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <ActionSheet onOpenChange={onOpenChange}>
      <ActionSheetTrigger render={<Button />}>Photo</ActionSheetTrigger>
      <ActionSheetContent title="This photo">
        <ActionSheetItem variant="danger" onPress={onDelete}>
          Delete
        </ActionSheetItem>
      </ActionSheetContent>
    </ActionSheet>
  );
}

const open = () => fireEvent.press(screen.getByRole('button', { name: 'Photo' }));

test('runs an action and closes', async () => {
  const onDelete = jest.fn();
  const onOpenChange = jest.fn();
  await render(<Example onDelete={onDelete} onOpenChange={onOpenChange} />);
  await open();
  expect(screen.getByText('This photo')).toBeOnTheScreen();

  await fireEvent.press(screen.getByText('Delete'));
  await act(async () => jest.runAllTimers());

  expect(onDelete).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test('closes on a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Example onOpenChange={onOpenChange} />);
  await open();

  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});
