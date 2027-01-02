import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { TextField } from '../text-field/text-field';
import { Field } from './field';

const meta = {
  title: 'Forms/Field',
  component: Field,
  args: {
    label: 'Email',
    description: 'We only write about orders',
    message: '',
    status: 'default',
    required: false,
    optional: false,
    orientation: 'vertical',
    disabled: false,
    children: null,
  },
  argTypes: {
    status: {
      control: 'select',
      options: ['default', 'invalid', 'valid', 'warning', 'validating'],
    },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
  },
  render: (args) => (
    <Field {...args}>
      <TextField placeholder="name@example.com" />
    </Field>
  ),
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Validated() {
  const [email, setEmail] = useState('');
  const valid = /^\S+@\S+\.\S+$/.test(email);
  return (
    <Field
      label="Email"
      required
      status={email === '' ? 'default' : valid ? 'valid' : 'invalid'}
      message={email === '' ? undefined : valid ? 'Looks good' : 'This is not an address yet'}
    >
      <TextField
        value={email}
        onValueChange={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </Field>
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-5">
      <Validated />
      <Field label="Name" optional message="As on your card" orientation="horizontal">
        <TextField />
      </Field>
      <Field label="City" status="warning" message="We do not deliver there yet">
        <TextField defaultValue="Vilnius" />
      </Field>
      <Field label="Handle" status="validating" message="Checking whether it is free">
        <TextField defaultValue="lurt" />
      </Field>
      <Field label="Plan" disabled description="Only the owner can change it">
        <TextField defaultValue="Free" />
      </Field>
    </View>
  ),
};
