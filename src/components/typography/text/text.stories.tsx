import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Text, type TextSize, type TextTone, type TextWeight } from './text';

const sizes: TextSize[] = ['xl', 'lg', 'md', 'sm', 'xs', '2xs'];
const weights: TextWeight[] = ['regular', 'medium', 'semibold'];
const tones: TextTone[] = [
  'default',
  'muted',
  'subtle',
  'accent',
  'success',
  'warning',
  'danger',
  'disabled',
];

const meta = {
  title: 'Typography/Text',
  component: Text,
  args: { children: 'The quick brown fox', size: 'xl', weight: 'regular', tone: 'default' },
  argTypes: {
    size: { control: 'select', options: sizes },
    weight: { control: 'select', options: weights },
    tone: { control: 'select', options: tones },
  },
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <View className="gap-2">
      {sizes.map((size) => (
        <View key={size} className="flex-row flex-wrap items-baseline gap-4">
          {weights.map((weight) => (
            <Text key={weight} size={size} weight={weight}>
              {size} {weight}
            </Text>
          ))}
        </View>
      ))}
    </View>
  ),
};

export const Tones: Story = {
  render: () => (
    <View className="gap-1">
      {tones.map((tone) => (
        <Text key={tone} size="md" tone={tone}>
          The {tone} tone
        </Text>
      ))}
    </View>
  ),
};
