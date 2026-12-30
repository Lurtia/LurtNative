import type { Meta, StoryObj } from '@storybook/react-native';
import { Plus } from 'lucide-react-native';
import { View } from 'react-native';

import type { ButtonSize, ButtonVariant } from './button-styles';
import { IconButton } from './icon-button';

const variants: ButtonVariant[] = [
  'primary',
  'secondary',
  'outline',
  'ghost',
  'ghost-neutral',
  'ghost-danger',
  'soft',
  'danger',
];
const sizes: ButtonSize[] = ['2xs', 'xs', 'sm', 'md', 'lg'];

const meta = {
  title: 'Forms/IconButton',
  component: IconButton,
  args: { 'aria-label': 'Add', variant: 'primary', size: 'md', children: <Plus /> },
  argTypes: {
    variant: { control: 'select', options: variants },
    size: { control: 'select', options: sizes },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-3">
      {variants.map((variant) => (
        <View key={variant} className="flex-row items-center gap-3">
          {sizes.map((size) => (
            <IconButton key={size} variant={variant} size={size} aria-label={`Add, ${size}`}>
              <Plus />
            </IconButton>
          ))}
        </View>
      ))}
    </View>
  ),
};
