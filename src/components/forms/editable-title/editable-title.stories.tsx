import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { EditableTitle } from './editable-title';

const meta = {
  title: 'Forms/EditableTitle',
  component: EditableTitle,
  args: {
    level: 'h1',
    defaultValue: 'Release notes',
    placeholder: 'Untitled',
    disabled: false,
    readOnly: false,
  },
  argTypes: {
    level: { control: 'select', options: ['display-xs', 'h1', 'h2', 'h3', 'h4'] },
  },
} satisfies Meta<typeof EditableTitle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-3">
      <EditableTitle defaultValue="Release notes" />
      <EditableTitle level="h3" defaultValue="A long title that runs on to a second line" />
      <EditableTitle level="h3" placeholder="Untitled" />
      <EditableTitle level="h3" defaultValue="Read only" readOnly />
      <EditableTitle level="h3" defaultValue="Disabled" disabled />
    </View>
  ),
};
