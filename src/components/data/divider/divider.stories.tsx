import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Divider, type DividerVariant } from './divider';

const variants: DividerVariant[] = ['full', 'inset', 'label'];

const meta = {
  title: 'Data/Divider',
  component: Divider,
  args: { variant: 'full', children: 'or' },
  argTypes: {
    variant: { control: 'inline-radio', options: variants },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    children: { control: 'text' },
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-6">
      <Divider />
      <Divider variant="inset" />
      <Divider>or continue with</Divider>
      <View className="flex-row items-center gap-3">
        <Text size="md">Left</Text>
        <Divider orientation="vertical" />
        <Text size="md">Right</Text>
      </View>
    </View>
  ),
};

function Changing() {
  const labels = ['', 'Today', 'Yesterday'];
  const [step, setStep] = useState(0);
  return (
    <View className="gap-4">
      <Divider>{labels[step % labels.length]}</Divider>
      <Button variant="secondary" onPress={() => setStep(step + 1)}>
        Change the label
      </Button>
    </View>
  );
}

export const ChangingLabel: Story = { render: () => <Changing /> };
