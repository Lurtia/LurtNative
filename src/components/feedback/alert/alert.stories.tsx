import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Alert, type AlertTone, type AlertVariant } from './alert';

const meta = {
  title: 'Feedback/Alert',
  component: Alert,
  args: {
    title: 'Your trial ends in three days',
    description: 'Pick a plan to keep your projects.',
    tone: 'info' as AlertTone,
    variant: 'tinted' as AlertVariant,
    closeButton: true,
    appear: false,
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['info', 'success', 'warning', 'danger'] },
    variant: { control: 'inline-radio', options: ['tinted', 'card'] },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => (
    <View className="w-full gap-3">
      {(['info', 'success', 'warning', 'danger'] as const).map((tone) => (
        <Alert
          key={tone}
          tone={tone}
          appear={false}
          collapseGap={12}
          title={`This is ${tone}`}
          action={<Button variant="secondary">Look</Button>}
        />
      ))}
    </View>
  ),
};
