import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Heading, type HeadingLevel } from './heading';

const levels: HeadingLevel[] = [
  'display-2xl',
  'display-xl',
  'display-lg',
  'display-md',
  'display-sm',
  'display-xs',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
];

const meta = {
  title: 'Typography/Heading',
  component: Heading,
  args: { children: 'Heading', level: 'h2' },
  argTypes: { level: { control: 'select', options: levels } },
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Levels: Story = {
  render: () => (
    <View className="gap-3">
      {levels.map((level) => (
        <Heading key={level} level={level} numberOfLines={1}>
          {level}
        </Heading>
      ))}
    </View>
  ),
};
