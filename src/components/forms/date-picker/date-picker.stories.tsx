import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Calendar } from './calendar';
import { DatePicker, DateRangePicker } from './date-picker';

const meta = {
  title: 'Forms/DatePicker',
  component: DatePicker,
  args: { label: 'Due date', size: 'md', disabled: false, readOnly: false, sheetOnPhones: false },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <DatePicker label="Due date" helper="Any weekday" />
      <DatePicker
        label="Delivery, from a sheet"
        sheetOnPhones
        isDateDisabled={(date) => date.getDay() === 0 || date.getDay() === 6}
        min={new Date()}
      />
      <DateRangePicker label="Stay" clearable />
      <DatePicker label="Reminder" clearable sheetOnPhones defaultValue={new Date()} />
      <DatePicker label="Disabled" disabled defaultValue={new Date(2026, 11, 31)} />
      <Calendar defaultValue={new Date()} />
      <Calendar mode="range" confirm />
    </View>
  ),
};
