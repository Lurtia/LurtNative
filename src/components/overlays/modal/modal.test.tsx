import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Modal, ModalClose, ModalContent, ModalTrigger, type ModalProps } from './modal';

function Example(props: Omit<ModalProps, 'children'>) {
  return (
    <Modal {...props}>
      <ModalTrigger render={<Button />}>Open</ModalTrigger>
      <ModalContent
        title="Delete the report?"
        description="It cannot be brought back."
        actions={<ModalClose render={<Button />}>Keep it</ModalClose>}
      >
        <Text>Three people can see it.</Text>
      </ModalContent>
    </Modal>
  );
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const backdrop = () =>
  fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));

test('opens from its trigger, named by its title', async () => {
  await render(<Example />);
  expect(screen.queryByText('Delete the report?')).not.toBeOnTheScreen();

  await press('Open');

  expect(screen.getByRole('header', { name: 'Delete the report?' })).toBeOnTheScreen();
  expect(screen.getByText('It cannot be brought back.')).toBeOnTheScreen();
  expect(screen.getByText('Three people can see it.')).toBeOnTheScreen();
});

test.each(['Close', 'Keep it'])('closes from the %s button', async (name) => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await press(name);

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});

test('closes on a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await backdrop();

  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('a dangerous one stays on a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Example variant="danger" defaultOpen onOpenChange={onOpenChange} />);

  await backdrop();

  expect(onOpenChange).not.toHaveBeenCalled();
});

test('closes on the escape gesture of a screen reader', async () => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await fireEvent(screen.getByText('Delete the report?'), 'accessibilityEscape');

  expect(onOpenChange).toHaveBeenCalledWith(false);
});
