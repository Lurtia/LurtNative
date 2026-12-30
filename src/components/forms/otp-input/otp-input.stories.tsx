import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { OtpInput } from './otp-input';

const meta = {
  title: 'Forms/OtpInput',
  component: OtpInput,
  args: { label: 'Code', length: 6, size: 'md', mask: false, loading: false, disabled: false },
  argTypes: { size: { control: 'inline-radio', options: ['md', 'lg'] } },
} satisfies Meta<typeof OtpInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Verified() {
  const [code, setCode] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'wrong'>('idle');
  return (
    <OtpInput
      label="Code from the message"
      helper="Try 123456"
      value={code}
      loading={state === 'checking'}
      error={state === 'wrong' ? 'That code is not right' : undefined}
      onValueChange={(next) => {
        setCode(next);
        setState('idle');
      }}
      onValueComplete={(next) => {
        setState('checking');
        setTimeout(() => setState(next === '123456' ? 'idle' : 'wrong'), 1500);
      }}
    />
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-5">
      <Verified />
      <OtpInput label="PIN" length={4} size="lg" mask />
      <OtpInput label="Voucher" validationType="alphanumeric" defaultValue="AB1" />
      <OtpInput label="Disabled" disabled defaultValue="12" />
    </View>
  ),
};
