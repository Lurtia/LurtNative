import type { Meta, StoryObj } from '@storybook/react-native';
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Star } from 'lucide-react-native';
import { View } from 'react-native';

import { Toggle } from './toggle';
import { ToggleGroup } from './toggle-group';

const meta = {
  title: 'Forms/Toggle',
  component: Toggle,
  args: { children: 'Favourite', variant: 'outline', size: 'md', disabled: false },
  argTypes: {
    variant: { control: 'inline-radio', options: ['ghost', 'outline'] },
    size: { control: 'inline-radio', options: ['xs', 'sm', 'md', 'lg'] },
  },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <View className="flex-row gap-2">
        <Toggle aria-label="Favourite" size="md" icon={<Star />} />
        <Toggle size="md" variant="outline" icon={<Star />}>
          Favourite
        </Toggle>
        <Toggle size="md" disabled defaultPressed>
          Locked
        </Toggle>
      </View>
      <ToggleGroup aria-label="Alignment" size="md" defaultValue={['left']}>
        <Toggle aria-label="Left" value="left" icon={<AlignLeft />} />
        <Toggle aria-label="Centre" value="center" icon={<AlignCenter />} />
        <Toggle aria-label="Right" value="right" icon={<AlignRight />} />
      </ToggleGroup>
      <ToggleGroup aria-label="Range" size="lg" defaultValue={['week']}>
        <Toggle value="day">Day</Toggle>
        <Toggle value="week">Week</Toggle>
        <Toggle value="month">Month</Toggle>
      </ToggleGroup>
      <ToggleGroup aria-label="Style" variant="separate" multiple>
        <Toggle value="bold" icon={<Bold />}>
          Bold
        </Toggle>
        <Toggle value="italic" icon={<Italic />}>
          Italic
        </Toggle>
      </ToggleGroup>
    </View>
  ),
};
