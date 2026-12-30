import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  type AlertDialogContentProps,
} from './alert-dialog';

function Example({
  onOpenChange,
  ...props
}: Partial<AlertDialogContentProps> & { onOpenChange?: (open: boolean) => void }) {
  return (
    <AlertDialog onOpenChange={onOpenChange}>
      <AlertDialogTrigger render={<Button />}>Open</AlertDialogTrigger>
      <AlertDialogContent title="Delete the file?" tone="danger" confirmLabel="Delete" {...props} />
    </AlertDialog>
  );
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('asks and closes on cancel', async () => {
  const onOpenChange = jest.fn();
  const onConfirm = jest.fn();
  await render(<Example onOpenChange={onOpenChange} onConfirm={onConfirm} />);
  await press('Open');
  expect(screen.getByRole('header', { name: 'Delete the file?' })).toBeOnTheScreen();

  await press('Cancel');

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(onConfirm).not.toHaveBeenCalled();
});

test('confirms and closes', async () => {
  const onOpenChange = jest.fn();
  const onConfirm = jest.fn();
  await render(<Example onOpenChange={onOpenChange} onConfirm={onConfirm} />);
  await press('Open');

  await press('Delete');

  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test('can be left again when its caller keeps it open after a confirmed promise', async () => {
  const onOpenChange = jest.fn();
  await render(
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent
        title="Delete the file?"
        confirmLabel="Delete"
        onConfirm={() => Promise.resolve()}
      />
    </AlertDialog>,
  );

  await press('Delete');
  await act(async () => {});

  expect(screen.getByRole('button', { name: 'Delete' })).not.toBeBusy();
  await press('Cancel');
  expect(onOpenChange).toHaveBeenCalledTimes(2);
});

test('stays open when onConfirm says false', async () => {
  const onOpenChange = jest.fn();
  await render(<Example onOpenChange={onOpenChange} onConfirm={() => false} />);
  await press('Open');

  await press('Delete');

  expect(onOpenChange).toHaveBeenCalledTimes(1);
});

test('waits for a promise, and does not ask twice meanwhile', async () => {
  let finish = () => {};
  const onConfirm = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const onOpenChange = jest.fn();
  await render(<Example onOpenChange={onOpenChange} onConfirm={onConfirm} />);
  await press('Open');

  await press('Delete');
  await press('Delete');
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Delete' })).toBeBusy();

  await act(async () => finish());

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test('stays open for another try when the promise fails', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  const onOpenChange = jest.fn();
  await render(
    <Example onOpenChange={onOpenChange} onConfirm={() => Promise.reject(new Error('no'))} />,
  );
  await press('Open');

  await press('Delete');
  await act(async () => {});

  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(error).toHaveBeenCalled();
  error.mockRestore();
});

test('a press outside answers nothing', async () => {
  const onOpenChange = jest.fn();
  await render(<Example onOpenChange={onOpenChange} />);
  await press('Open');

  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));

  expect(onOpenChange).toHaveBeenCalledTimes(1);
});
