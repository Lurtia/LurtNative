import type { Meta, StoryObj } from '@storybook/react-native';
import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '../../forms/button';
import { Card, CardDescription, CardTitle } from '../card';
import { BarChart } from './bar-chart';

const one = [{ key: 'revenue', label: 'Revenue' }];
const devices = [
  { key: 'desktop', label: 'Desktop' },
  { key: 'mobile', label: 'Mobile' },
  { key: 'tablet', label: 'Tablet' },
];
const months = ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const revenue = months.slice(1).map((label, index) => ({
  label,
  values: { revenue: [32, 41, 38, 52, 47, 61][index] },
}));
const traffic = months.slice(3).map((label, index) => ({
  label,
  values: {
    desktop: [58, 52, 47, 49][index],
    mobile: [31, 36, 44, 40][index],
    tablet: [11, 12, 9, 15][index],
  },
}));
const thousands = (value: number) => `$${(value * 1000).toLocaleString('en-US')}`;

function Frame({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {description ? <CardDescription>{description}</CardDescription> : null}
      <View className="pt-3">{children}</View>
    </Card>
  );
}

const meta = {
  title: 'Data/BarChart',
  component: BarChart,
  args: {
    data: revenue,
    series: one,
    'aria-label': 'Revenue by month',
    orientation: 'vertical',
    stacked: false,
    formatValue: thousands,
    formatTick: String,
  },
  argTypes: { orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] } },
  render: (args) => (
    <Frame title="Revenue by month" description="Last 6 months, in thousands of dollars">
      <BarChart {...args} />
    </Frame>
  ),
} satisfies Meta<typeof BarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <ScrollView contentContainerClassName="gap-4">
      <Frame title="Grouped" description="Visits by device">
        <BarChart aria-label="Grouped columns" data={traffic} series={devices} />
      </Frame>
      <Frame title="Stacked" description="Visits by device">
        <BarChart
          aria-label="Stacked columns"
          data={traffic}
          series={devices}
          stacked
          onSelect={() => {}}
        />
      </Frame>
      <Frame title="Bars" description="Open issues by assignee">
        <BarChart
          aria-label="Open issues by assignee"
          orientation="horizontal"
          categoryWidth={128}
          data={[
            { label: 'Anna Kowalska', values: { issues: 24 } },
            { label: 'Jan Nowak', values: { issues: 17 } },
            { label: 'Maria Wiśniewska', values: { issues: 9 } },
            { label: 'Unassigned', values: { issues: 4 } },
          ]}
          series={[{ key: 'issues', label: 'Issues' }]}
        />
      </Frame>
      <Frame title="Gains and losses" description="Stacked around zero">
        <BarChart
          aria-label="Gains and losses"
          stacked
          data={[
            { label: 'Oct', values: { new: 14, lost: -6 } },
            { label: 'Nov', values: { new: 18, lost: -9 } },
            { label: 'Dec', values: { new: 9, lost: -12 } },
          ]}
          series={[
            { key: 'new', label: 'New' },
            { key: 'lost', label: 'Lost' },
          ]}
        />
      </Frame>
      <Frame title="Empty">
        <BarChart aria-label="Revenue by month" data={[]} series={one} />
      </Frame>
    </ScrollView>
  ),
};

/** Values, categories and series that come and go. */
function Changing() {
  const [count, setCount] = useState(4);
  const [shift, setShift] = useState(false);
  const [both, setBoth] = useState(false);
  const [lying, setLying] = useState(false);
  const data = months.slice(0, count).map((label, index) => ({
    label,
    values: {
      now: ((index * 17) % 23) + (shift ? 40 : 8),
      before: ((index * 11) % 19) + 6,
    },
  }));
  const series = [
    { key: 'now', label: '2026' },
    ...(both ? [{ key: 'before', label: '2025' }] : []),
  ];
  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        <Button variant="secondary" onPress={() => setShift(!shift)}>
          Values
        </Button>
        <Button variant="secondary" onPress={() => setCount(count === 4 ? 7 : 4)}>
          Months
        </Button>
        <Button variant="secondary" onPress={() => setBoth(!both)}>
          Series
        </Button>
        <Button variant="secondary" onPress={() => setLying(!lying)}>
          Orientation
        </Button>
      </View>
      <Frame title="Revenue">
        <BarChart
          aria-label="Revenue"
          orientation={lying ? 'horizontal' : 'vertical'}
          data={data}
          series={series}
        />
      </Frame>
    </View>
  );
}

export const ChangingData: Story = { render: () => <Changing /> };
