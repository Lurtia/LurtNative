import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Field } from '../field/field';
import { Radio } from './radio';
import { RadioGroup } from './radio-group';

const meta = {
  title: 'Forms/Radio',
  component: RadioGroup,
  args: { disabled: false, 'aria-label': 'Plan', defaultValue: 'free' },
  render: (args) => (
    <RadioGroup {...args}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" />
      <Radio value="team" label="Team" />
    </RadioGroup>
  ),
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-6">
      <Field label="Delivery">
        <RadioGroup defaultValue="courier">
          <Radio size="md" value="courier" label="Courier" description="Two working days" />
          <Radio size="md" value="pickup" label="Pick-up point" description="Three working days" />
          <Radio size="md" value="drone" label="Drone" disabled />
        </RadioGroup>
      </Field>
      <Field label="Size" status="invalid" message="Pick a size">
        <RadioGroup className="flex-row gap-6">
          <Radio value="s" label="S" />
          <Radio value="m" label="M" />
          <Radio value="l" label="L" />
        </RadioGroup>
      </Field>
    </View>
  ),
};
