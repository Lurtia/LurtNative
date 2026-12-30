import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Text } from '../../typography/text';
import { ColorDot } from './color-dot';

const colors = [
  ['Bug', '#dc2626'],
  ['Feature', '#7c3aed'],
  ['Docs', '#0891b2'],
] as const;

const meta = {
  title: 'Data/ColorDot',
  component: ColorDot,
  args: { color: '#7c3aed' },
  argTypes: { color: { control: 'color' } },
} satisfies Meta<typeof ColorDot>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Labels: Story = {
  render: () => (
    <View className="gap-2">
      {colors.map(([name, color]) => (
        <View key={name} className="flex-row items-center gap-2">
          <ColorDot color={color} />
          <Text size="md">{name}</Text>
        </View>
      ))}
    </View>
  ),
};
