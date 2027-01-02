import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Card, CardTitle } from '../card';
import { ScatterChart } from './scatter-chart';

const points = Array.from({ length: 24 }, (_, index) => ({
  key: `ISS-${index}`,
  label: `ISS-${100 + index}`,
  x: (index * 37) % 31,
  y: ((index * 13) % 17) + 1,
  series: index % 3 === 0 ? 'bug' : 'feature',
}));

const meta = {
  title: 'Data/ScatterChart',
  component: ScatterChart,
  args: {
    points,
    series: [
      { key: 'feature', label: 'Feature' },
      { key: 'bug', label: 'Bug' },
    ],
    references: [{ value: 9, label: 'Median' }],
    xLabel: 'Day',
    yLabel: 'Days open',
    'aria-label': 'Cycle time',
  },
  render: (args) => (
    <Card>
      <CardTitle>Cycle time</CardTitle>
      <View className="pt-3">
        <ScatterChart {...args} />
      </View>
    </Card>
  ),
} satisfies Meta<typeof ScatterChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
