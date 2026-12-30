import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Slider } from './slider';

const meta = {
  title: 'Forms/Slider',
  component: Slider,
  args: { label: 'Volume', defaultValue: 40, showValue: true, step: 1, disabled: false },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-5">
      <Slider label="Volume" showValue defaultValue={40} />
      <Slider
        label="Price"
        showValue
        defaultValue={[20, 80] as number[]}
        formatValue={(value) => `€${value}`}
      />
      <Slider label="Rating" defaultValue={3} min={1} max={5} scale={[1, 2, 3, 4, 5]} />
      <Slider label="Budget" defaultValue={90} error="That is over the limit" />
      <Slider label="Locked" defaultValue={60} disabled />
    </View>
  ),
};
