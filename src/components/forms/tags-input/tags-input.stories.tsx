import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { TagsInput } from './tags-input';

const meta = {
  title: 'Forms/TagsInput',
  component: TagsInput,
  args: { label: 'Tags', placeholder: 'Add a tag', size: 'sm', disabled: false, readOnly: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof TagsInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <TagsInput label="Tags" placeholder="Add a tag" defaultValue={['design', 'mobile']} />
      <TagsInput
        label="Skills, with suggestions"
        suggestions={['React', 'Swift', 'Kotlin', 'Rust', 'TypeScript']}
        defaultValue={['React']}
      />
      <TagsInput
        label="Emails"
        keyboardType="email-address"
        autoCapitalize="none"
        validate={(tag) => (tag.includes('@') ? null : `“${tag}” is not an address.`)}
      />
      <TagsInput label="Disabled" disabled defaultValue={['locked']} />
    </View>
  ),
};
