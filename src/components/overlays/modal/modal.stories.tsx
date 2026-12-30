import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { TextField } from '../../forms/text-field';
import { Modal, ModalClose, ModalContent, ModalTrigger, type ModalType } from './modal';

const meta = {
  title: 'Overlays/Modal',
  component: Modal,
  args: { type: 'info' as ModalType, children: null },
  argTypes: { type: { control: 'inline-radio', options: ['info', 'confirm', 'danger', 'form'] } },
  render: ({ type }) => (
    <Modal type={type}>
      <ModalTrigger render={<Button size="md" />}>Open the modal</ModalTrigger>
      <ModalContent
        title={type === 'danger' ? 'Delete the report?' : 'Report ready'}
        description="Everyone on the team can read it."
        actions={
          <>
            <ModalClose render={<Button size="md" variant="secondary" />}>Cancel</ModalClose>
            <ModalClose
              render={<Button size="md" variant={type === 'danger' ? 'danger' : 'primary'} />}
            >
              {type === 'danger' ? 'Delete' : 'Done'}
            </ModalClose>
          </>
        }
      >
        {type === 'form' ? <TextField size="md" label="Name" /> : null}
      </ModalContent>
    </Modal>
  ),
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Danger: Story = { args: { type: 'danger' } };
export const Form: Story = { args: { type: 'form' } };
