import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Checkbox } from '../checkbox/checkbox';
import { CheckboxGroup } from './checkbox-group';
import { CheckboxTile } from './checkbox-tile';

const meta = {
  title: 'Forms/CheckboxGroup',
  component: CheckboxGroup,
  args: { label: 'Toppings', description: 'As many as you like', disabled: false },
  render: (args) => (
    <CheckboxGroup {...args}>
      <Checkbox value="basil" label="Basil" />
      <Checkbox value="olives" label="Olives" />
      <Checkbox value="mushrooms" label="Mushrooms" />
    </CheckboxGroup>
  ),
} satisfies Meta<typeof CheckboxGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-6">
      <CheckboxGroup label="Days" layout="horizontal" defaultValue={['mon']}>
        <Checkbox value="mon" label="Monday" />
        <Checkbox value="tue" label="Tuesday" />
        <Checkbox value="wed" label="Wednesday" />
      </CheckboxGroup>
      <CheckboxGroup
        label="Notify me"
        layout="nested"
        allValues={['orders', 'news']}
        defaultValue={['orders']}
      >
        <Checkbox parent label="About everything" />
        <Checkbox value="orders" label="Orders" />
        <Checkbox value="news" label="News" />
      </CheckboxGroup>
      <CheckboxGroup label="Extras" layout="tiles" defaultValue={['gift']}>
        <CheckboxTile value="gift" label="Gift wrap" description="Recycled paper" meta="€3" />
        <CheckboxTile value="note" label="A note inside" meta="Free" />
        <CheckboxTile value="fast" label="Express" meta="€12" disabled />
      </CheckboxGroup>
      <CheckboxGroup label="Terms" error="Accept the terms to go on">
        <Checkbox value="terms" label="I accept the terms" />
      </CheckboxGroup>
    </View>
  ),
};
