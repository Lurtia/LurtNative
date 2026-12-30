import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover';

function Example({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  return (
    <Popover onOpenChange={onOpenChange}>
      <PopoverTrigger render={<Button />}>Details</PopoverTrigger>
      <PopoverContent title="Storage" description="12 GB of 64 GB">
        <PopoverClose render={<Button />}>Got it</PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Details', includeHiddenElements: true });

test('opens from its trigger and says so', async () => {
  await render(<Example />);
  expect(trigger()).not.toBeExpanded();

  await fireEvent.press(trigger());

  expect(screen.getByRole('header', { name: 'Storage' })).toBeOnTheScreen();
  expect(screen.getByText('12 GB of 64 GB')).toBeOnTheScreen();
  expect(trigger()).toBeExpanded();
});

test('closes from a close button and on a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Example onOpenChange={onOpenChange} />);

  await fireEvent.press(trigger());
  await fireEvent.press(screen.getByRole('button', { name: 'Got it' }));
  expect(onOpenChange).toHaveBeenLastCalledWith(false);

  await fireEvent.press(trigger());
  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});
