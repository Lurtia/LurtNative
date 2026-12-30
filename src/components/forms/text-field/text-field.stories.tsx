import type { Meta, StoryObj } from '@storybook/react-native';
import { Eye, EyeOff, Mail, Search } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { IconButton } from '../button/icon-button';
import { TextField } from './text-field';

const meta = {
  title: 'Forms/TextField',
  component: TextField,
  args: {
    label: 'Email',
    placeholder: 'you@example.com',
    helper: 'We never share it',
    size: 'md',
    loading: false,
    disabled: false,
  },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Password() {
  const [shown, setShown] = useState(false);
  return (
    <TextField
      size="md"
      label="Password"
      defaultValue="correct horse"
      secureTextEntry={!shown}
      autoCapitalize="none"
      trailingIcon={
        <IconButton
          variant="ghost-neutral"
          size="xs"
          aria-label={shown ? 'Hide password' : 'Show password'}
          onPress={() => setShown(!shown)}
        >
          {shown ? <EyeOff /> : <Eye />}
        </IconButton>
      }
    />
  );
}

function Email() {
  const [value, setValue] = useState('ada@');
  const invalid = !/^\S+@\S+\.\S+$/.test(value);
  return (
    <TextField
      size="md"
      label="Email"
      value={value}
      onValueChange={setValue}
      leadingIcon={<Mail />}
      keyboardType="email-address"
      autoCapitalize="none"
      helper="Press a key to check it"
      error={invalid && 'Enter a whole address'}
    />
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <Email />
      <Password />
      <TextField aria-label="Search" placeholder="Search" leadingIcon={<Search />} />
      <TextField label="Loading" placeholder="Checking the name" loading />
      <TextField label="Disabled" defaultValue="Cannot change" disabled />
      <TextField size="lg" label="Large" placeholder="48px high" />
    </View>
  ),
};
