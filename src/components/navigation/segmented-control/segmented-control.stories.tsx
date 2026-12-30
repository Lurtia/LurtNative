import type { Meta, StoryObj } from '@storybook/react-native';
import { CalendarDays, List, Map } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Segment, SegmentedControl, type SegmentedControlSize } from './segmented-control';

const meta = {
  title: 'Navigation/SegmentedControl',
  component: SegmentedControl,
  args: { size: 'md' as SegmentedControlSize, fullWidth: false, disabled: false, children: null },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] } },
  render: (args) => (
    <SegmentedControl {...args} aria-label="Range" defaultValue="week">
      <Segment value="day">Day</Segment>
      <Segment value="week">Week</Segment>
      <Segment value="month">Month</Segment>
    </SegmentedControl>
  ),
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <SegmentedControl key={size} size={size} aria-label="View" defaultValue="list">
          <Segment value="list" icon={<List />}>
            List
          </Segment>
          <Segment value="calendar" icon={<CalendarDays />}>
            Calendar
          </Segment>
          <Segment value="map" icon={<Map />}>
            Map
          </Segment>
        </SegmentedControl>
      ))}
      <SegmentedControl fullWidth aria-label="Range" defaultValue="day">
        <Segment value="day">Day</Segment>
        <Segment value="week">Week</Segment>
        <Segment value="month" disabled>
          Month
        </Segment>
      </SegmentedControl>
      <SegmentedControl aria-label="Layout" defaultValue="list">
        <Segment value="list" icon={<List />} aria-label="List" />
        <Segment value="map" icon={<Map />} aria-label="Map" />
      </SegmentedControl>
    </View>
  ),
};

function Changing() {
  const [more, setMore] = useState(false);
  return (
    <View className="gap-4">
      <Button onPress={() => setMore((now) => !now)}>Add or remove a segment</Button>
      <SegmentedControl aria-label="Range" defaultValue="day">
        <Segment value="day">Day</Segment>
        <Segment value="week">{more ? 'Working week' : 'Week'}</Segment>
        {more ? <Segment value="year">Year</Segment> : null}
      </SegmentedControl>
    </View>
  );
}

export const ChangingContent: Story = { render: () => <Changing /> };
