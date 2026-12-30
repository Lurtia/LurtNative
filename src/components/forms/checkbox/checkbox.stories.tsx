import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Checkbox } from './checkbox';

const meta = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  args: { label: 'Remember me', size: 'md', disabled: false, indeterminate: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md'] } },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const toppings = ['Basil', 'Olives', 'Mushrooms'];

function Toppings() {
  const [picked, setPicked] = useState(['Basil']);
  return (
    <View>
      <Checkbox
        label="All toppings"
        checked={picked.length === toppings.length}
        indeterminate={picked.length > 0 && picked.length < toppings.length}
        onCheckedChange={(all) => setPicked(all ? toppings : [])}
      />
      <View className="ps-7">
        {toppings.map((topping) => (
          <Checkbox
            key={topping}
            label={topping}
            checked={picked.includes(topping)}
            onCheckedChange={(checked) =>
              setPicked(
                checked ? [...picked, topping] : picked.filter((entry) => entry !== topping),
              )
            }
          />
        ))}
      </View>
    </View>
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <Toppings />
      <Checkbox size="md" label="Newsletter" description="One letter a month, no more" />
      <Checkbox label="Disabled" disabled />
      <Checkbox label="Disabled and checked" disabled defaultChecked />
    </View>
  ),
};
