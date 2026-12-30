import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { ProgressBar } from './progress-bar';
import { ProgressCircle } from './progress-circle';

const meta = {
  title: 'Feedback/Progress',
  component: ProgressBar,
  args: { value: 40, tone: 'accent', 'aria-label': 'Upload' },
  argTypes: {
    value: { control: { type: 'range', min: 0, max: 100 } },
    tone: { control: 'inline-radio', options: ['accent', 'success', 'warning', 'danger'] },
  },
} satisfies Meta<typeof ProgressBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bar: Story = {};

export const Circle: Story = {
  render: ({ value, tone }) => (
    <View className="flex-row items-center gap-4">
      <ProgressCircle value={value} tone={tone} aria-label="Storage" />
      <ProgressCircle value={value} tone={tone} size="lg" caption="used" aria-label="Storage" />
    </View>
  ),
};
