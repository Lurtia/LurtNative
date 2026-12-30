import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { TextField } from '../../forms/text-field';
import { KeyboardAwareScrollView } from './keyboard-aware-scroll-view';

const meta = {
  title: 'Layout/KeyboardAwareScrollView',
  component: KeyboardAwareScrollView,
} satisfies Meta<typeof KeyboardAwareScrollView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Form: Story = {
  render: () => (
    <KeyboardAwareScrollView className="h-96" contentContainerClassName="gap-4">
      {['Name', 'Email', 'City', 'Street', 'Phone'].map((label) => (
        <TextField key={label} size="md" label={label} />
      ))}
      <Button size="md">Save</Button>
    </KeyboardAwareScrollView>
  ),
};
