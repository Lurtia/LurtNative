import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { SearchInput } from './search-input';

const meta = {
  title: 'Forms/SearchInput',
  component: SearchInput,
  args: {
    'aria-label': 'Search',
    size: 'sm',
    variant: 'outline',
    loading: false,
    disabled: false,
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['outline', 'filled'] },
  },
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <SearchInput aria-label="Search orders" placeholder="Search orders" />
      <SearchInput aria-label="Search" variant="filled" shortcut="⌘K" shortcutLabel="Command K" />
      <SearchInput aria-label="Search, loading" size="md" defaultValue="lamp" loading />
      <SearchInput aria-label="Search, disabled" disabled />
    </View>
  ),
};
