import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Card, CardTitle } from '../card';
import { LineChart } from './line-chart';

const days = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const done = [4, 7, 12, 15, 21, 28, 30, null, null, null];
const progress = days.map((label, index) => ({
  label,
  title: `Day ${label}`,
  values: { done: done[index], plan: (index + 1) * 4.5 },
}));
const series = [
  { key: 'done', label: 'Done', area: true },
  { key: 'plan', label: 'Plan', dashed: true },
];

const meta = {
  title: 'Data/LineChart',
  component: LineChart,
  args: {
    data: progress,
    series,
    'aria-label': 'Sprint progress',
    references: [{ value: 45, label: 'Scope' }],
    zero: true,
  },
  render: (args) => (
    <Card>
      <CardTitle>Sprint progress</CardTitle>
      <View className="pt-3">
        <LineChart {...args} />
      </View>
    </Card>
  ),
} satisfies Meta<typeof LineChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Changing() {
  const [shift, setShift] = useState(false);
  const [short, setShort] = useState(false);
  const data = progress.slice(0, short ? 6 : 10).map((each, index) => ({
    ...each,
    values: {
      ...each.values,
      done: each.values.done == null ? null : each.values.done + (shift ? (index % 3) * 6 : 0),
    },
  }));
  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <Button variant="secondary" onPress={() => setShift(!shift)}>
          Values
        </Button>
        <Button variant="secondary" onPress={() => setShort(!short)}>
          Days
        </Button>
      </View>
      <LineChart aria-label="Sprint progress" data={data} series={series} />
    </View>
  );
}

export const ChangingData: Story = { render: () => <Changing /> };
