import type { Meta, StoryObj } from '@storybook/react-native';
import { AtSign, Check, Copy, Search } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { InputAddon } from './input-addon';
import { InputAddonButton, InputAddonIconButton } from './input-addon-button';
import { InputAddonSelect } from './input-addon-select';
import { InputGroup } from './input-group';

const meta = {
  title: 'Forms/InputGroup',
  component: InputGroup,
  args: { label: 'Website', size: 'sm', disabled: false, loading: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  render: (args) => (
    <InputGroup {...args} leadingAddon={<InputAddon>https://</InputAddon>} placeholder="lurt.dev" />
  ),
} satisfies Meta<typeof InputGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

const currencies = [
  { value: 'eur', label: 'EUR' },
  { value: 'pln', label: 'PLN' },
  { value: 'usd', label: 'USD' },
];

function CopyLink() {
  const [copied, setCopied] = useState(false);
  return (
    <InputGroup
      aria-label="Invite link"
      size="md"
      defaultValue="lurt.dev/invite/a1b2"
      trailingAddon={
        <InputAddonIconButton
          aria-label={copied ? 'Copied' : 'Copy link'}
          onPress={() => setCopied(!copied)}
        >
          {copied ? <Check /> : <Copy />}
        </InputAddonIconButton>
      }
    />
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <InputGroup
        label="Website"
        leadingAddon={<InputAddon>https://</InputAddon>}
        placeholder="lurt.dev"
      />
      <InputGroup
        label="Price"
        size="md"
        keyboardType="decimal-pad"
        leadingAddon={<InputAddon>€</InputAddon>}
        trailingAddon={
          <InputAddonSelect aria-label="Currency" defaultValue="eur" options={currencies} />
        }
      />
      <InputGroup
        aria-label="Handle"
        size="lg"
        leadingAddon={
          <InputAddon variant="icon">
            <AtSign />
          </InputAddon>
        }
        trailingAddon={<InputAddonButton>Claim</InputAddonButton>}
      />
      <CopyLink />
      <InputGroup
        aria-label="Disabled"
        disabled
        leadingAddon={
          <InputAddon variant="icon">
            <Search />
          </InputAddon>
        }
        trailingAddon={<InputAddon>.com</InputAddon>}
      />
    </View>
  ),
};
