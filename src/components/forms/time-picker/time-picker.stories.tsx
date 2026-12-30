import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { TimeField } from './time-field';
import { TimePicker } from './time-picker';

const meta = {
  title: 'Forms/TimePicker',
  component: TimePicker,
  args: { type: 'wheel', hourCycle: 'h23', disabled: false, readOnly: false },
  argTypes: {
    type: { control: 'inline-radio', options: ['wheel', 'typed', 'slots'] },
    hourCycle: { control: 'inline-radio', options: ['h23', 'h12'] },
  },
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <TimeField label="Alarm" />
      <TimeField label="Meeting, typed" type="typed" min="09:00" max="18:00" />
      <TimeField label="Pick-up, from a sheet" type="slots" popup="sheet" min="09:00" max="17:00" />
      <TimeField label="Disabled" disabled defaultValue="14:30" />
      <TimePicker defaultValue="14:30" hourCycle="h12" />
      <TimePicker type="typed" defaultValue="14:30" />
      <TimePicker type="slots" min="09:00" max="14:00" defaultValue="10:30" />
    </View>
  ),
};
