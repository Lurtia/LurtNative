import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { TextField } from '../../forms/text-field';
import { Modal, ModalClose, ModalContent, ModalTrigger, type ModalVariant } from './modal';

const meta = {
  title: 'Overlays/Modal',
  component: Modal,
  args: { variant: 'info' as ModalVariant, children: null },
  argTypes: {
    variant: { control: 'inline-radio', options: ['info', 'confirm', 'danger', 'form'] },
  },
  render: ({ variant }) => (
    <Modal variant={variant}>
      <ModalTrigger render={<Button size="md" />}>Open the modal</ModalTrigger>
      <ModalContent
        title={variant === 'danger' ? 'Delete the report?' : 'Report ready'}
        description="Everyone on the team can read it."
        actions={
          <>
            <ModalClose render={<Button size="md" variant="secondary" />}>Cancel</ModalClose>
            <ModalClose
              render={<Button size="md" variant={variant === 'danger' ? 'danger' : 'primary'} />}
            >
              {variant === 'danger' ? 'Delete' : 'Done'}
            </ModalClose>
          </>
        }
      >
        {variant === 'form' ? <TextField size="md" label="Name" /> : null}
      </ModalContent>
    </Modal>
  ),
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Danger: Story = { args: { variant: 'danger' } };
export const Form: Story = { args: { variant: 'form' } };
