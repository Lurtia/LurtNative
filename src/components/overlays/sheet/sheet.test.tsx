import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { BackHandler, Text } from 'react-native';

import { Button } from '../../forms/button/button';
import { Sheet, SheetClose, SheetContent, SheetTrigger, type SheetProps } from './sheet';

function Example(props: Omit<SheetProps, 'children'>) {
  return (
    <Sheet {...props}>
      <SheetTrigger render={<Button />}>Open</SheetTrigger>
      <SheetContent
        title="Filters"
        description="Pick what to show"
        actions={<SheetClose render={<Button />}>Apply</SheetClose>}
      />
    </Sheet>
  );
}

test('opens from its trigger, named by its title', async () => {
  await render(<Example />);
  expect(screen.queryByText('Filters')).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Open' })).not.toBeExpanded();

  await fireEvent.press(screen.getByRole('button', { name: 'Open' }));

  expect(screen.getByRole('header', { name: 'Filters' })).toBeOnTheScreen();
  expect(screen.getByText('Pick what to show')).toBeOnTheScreen();
  // The sheet is modal: what is behind it is out of a screen reader's reach.
  expect(screen.queryByRole('button', { name: 'Open' })).not.toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Open', includeHiddenElements: true })).toBeExpanded();
});

test.each(['Close', 'Apply'])('closes from the %s button', async (name) => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await fireEvent.press(screen.getByRole('button', { name }));

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(screen.queryByText('Filters')).not.toBeOnTheScreen();
});

test('tells its caller when it is swiped away', async () => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await fireEvent.press(screen.getByTestId('sheet-swipe-away', { includeHiddenElements: true }));

  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('closes on the Android back button', async () => {
  const listen = jest.spyOn(BackHandler, 'addEventListener');
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  const back = listen.mock.calls.at(-1)![1];
  await act(() => {
    back({} as Parameters<typeof back>[0]);
  });

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(screen.queryByText('Filters')).not.toBeOnTheScreen();
});

test('closes on the escape gesture of a screen reader', async () => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await fireEvent(screen.getByText('Filters'), 'accessibilityEscape');

  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('follows its caller', async () => {
  const view = await render(<Example open={false} />);
  await view.rerender(<Example open />);
  expect(screen.getByText('Filters')).toBeOnTheScreen();

  await view.rerender(<Example open={false} />);
  expect(screen.queryByText('Filters')).not.toBeOnTheScreen();
});

test('is a dialog named by its title', async () => {
  const view = await render(<Example defaultOpen />);
  expect(screen.getByLabelText('Filters')).toHaveProp('role', 'dialog');
  await view.unmount();

  await render(
    <Sheet defaultOpen>
      <SheetContent title={<Text>Sort by</Text>} />
    </Sheet>,
  );
  expect(screen.getByLabelText('Sort by')).toHaveProp('role', 'dialog');
});

test('comes back when its caller keeps it open', async () => {
  const onOpenChange = jest.fn();
  await render(<Example open onOpenChange={onOpenChange} />);

  await fireEvent.press(screen.getByTestId('sheet-swipe-away', { includeHiddenElements: true }));

  expect(onOpenChange).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Filters')).toBeOnTheScreen();
});

test('takes a footer that comes and goes while open', async () => {
  const sheet = (footer?: string) => (
    <Sheet defaultOpen>
      <SheetContent title="Share" actions={footer ? <Text>{footer}</Text> : null} />
    </Sheet>
  );
  const view = await render(sheet());
  await view.rerender(sheet('Sent'));
  expect(screen.getByText('Sent', { includeHiddenElements: true })).toBeTruthy();
  await view.rerender(sheet());
  expect(screen.queryByText('Sent')).toBeNull();
});
