import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Text } from '../../typography/text';
import { Reactions, type Reaction } from './reactions';

const some: Reaction[] = [
  { emoji: '👍', count: 3, reacted: true, users: ['Ada', 'Grace', 'You'] },
  { emoji: '🎉', count: 1, users: ['Alan'] },
  { emoji: '👀', count: 9, users: ['Ada', 'Grace', 'Alan'] },
];

const meta = {
  title: 'Data/Reactions',
  component: Reactions,
  args: { readOnly: false, disabled: false },
  argTypes: { readOnly: { control: 'boolean' }, disabled: { control: 'boolean' } },
  render: (args) => <Reactions defaultValue={some} {...args} />,
} satisfies Meta<typeof Reactions>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Controlled() {
  const [reactions, setReactions] = useState(some);
  const [last, setLast] = useState('');
  return (
    <View className="gap-3">
      <Reactions
        value={reactions}
        onValueChange={(next, { emoji, action }) => {
          setReactions(next);
          setLast(`${action} ${emoji}`);
        }}
      />
      <Text size="sm" tone="muted">
        Last: {last}
      </Text>
    </View>
  );
}

export const ControlledValue: Story = { render: () => <Controlled /> };

export const States: Story = {
  render: () => (
    <View className="gap-3">
      <Reactions aria-label="Editable" defaultValue={some} />
      <Reactions aria-label="Read-only" readOnly defaultValue={some} />
      <Reactions aria-label="Disabled" disabled defaultValue={some} />
      <Reactions aria-label="Empty" />
    </View>
  ),
};
