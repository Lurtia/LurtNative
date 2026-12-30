import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { PasswordInput } from './password-input';
import { PasswordRequirement, PasswordRequirements } from './password-requirement';
import { PasswordStrength, type PasswordStrengthLevel } from './password-strength';

const meta = {
  title: 'Forms/PasswordInput',
  component: PasswordInput,
  args: { label: 'Password', size: 'sm', lockIcon: true, disabled: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function NewPassword() {
  const [value, setValue] = useState('');
  const rules = [
    { label: '8 characters or more', met: value.length >= 8 },
    { label: 'A number', met: /\d/.test(value) },
    { label: 'A symbol', met: /[^A-Za-z0-9]/.test(value) },
  ];
  const score = rules.filter((rule) => rule.met).length;
  const level: PasswordStrengthLevel =
    value === '' ? 'empty' : (['weak', 'fair', 'good', 'strong'] as const)[score]!;

  return (
    <View className="gap-2">
      <PasswordInput
        label="New password"
        autoComplete="new-password"
        value={value}
        onValueChange={setValue}
      />
      <PasswordStrength level={level} />
      <PasswordRequirements>
        {rules.map((rule) => (
          <PasswordRequirement key={rule.label} met={rule.met}>
            {rule.label}
          </PasswordRequirement>
        ))}
      </PasswordRequirements>
    </View>
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-5">
      <PasswordInput label="Password" defaultValue="correct horse" />
      <NewPassword />
      <PasswordInput label="Large" size="lg" lockIcon={false} />
      <PasswordInput label="Disabled" disabled defaultValue="secret" />
    </View>
  ),
};
