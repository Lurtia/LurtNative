import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Textarea } from './textarea';

const meta = {
  title: 'Forms/Textarea',
  component: Textarea,
  args: { label: 'Note', placeholder: 'Anything we should know?', rows: 3, disabled: false },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <Textarea label="Note" helper="The courier reads it" />
      <Textarea label="Bio" rows={5} defaultValue={'Designs chairs.\nBuilds them too.'} />
      <Textarea label="Reason" error="Say why you are leaving" />
      <Textarea label="Summary" loading defaultValue="Writing…" />
      <Textarea label="Locked" disabled defaultValue="Only the owner can change this" />
    </View>
  ),
};
