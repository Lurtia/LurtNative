import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { NumberInput } from './number-input';

const meta = {
  title: 'Forms/NumberInput',
  component: NumberInput,
  args: { label: 'Guests', size: 'md', defaultValue: 2, disabled: false, readOnly: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <NumberInput label="Guests" defaultValue={2} min={1} max={8} />
      <NumberInput
        label="Price"
        size="lg"
        defaultValue={25}
        step={0.5}
        min={0}
        locale="de-DE"
        format={{ style: 'currency', currency: 'EUR' }}
      />
      <NumberInput label="Quantity" size="md" step={5} snapOnStep defaultValue={12} />
      <NumberInput label="Locked" disabled defaultValue={3} />
    </View>
  ),
};
