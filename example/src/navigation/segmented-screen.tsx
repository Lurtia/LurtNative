import { Button, Segment, SegmentedControl, Text } from '@lurtia/lurt-native';
import { CalendarDays, List, Map } from 'lucide-react-native';
import { useState } from 'react';

import { Demo, Screen } from './screen';

export function SegmentedScreen({ onBack }: { onBack: () => void }) {
  const [range, setRange] = useState('week');
  const [more, setMore] = useState(false);
  return (
    <Screen title="SegmentedControl" onBack={onBack}>
      <Demo title="Sizes">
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
      </Demo>
      <Demo title="Full width">
        <SegmentedControl fullWidth aria-label="Range" value={range} onValueChange={setRange}>
          <Segment value="day">Day</Segment>
          <Segment value="week">Week</Segment>
          <Segment value="month">Month</Segment>
          <Segment value="year" disabled>
            Year
          </Segment>
        </SegmentedControl>
        <Text size="md" tone="muted">{`Showing one ${range}`}</Text>
      </Demo>
      <Demo title="Icons only">
        <SegmentedControl aria-label="Layout" defaultValue="list">
          <Segment value="list" icon={<List />} aria-label="List" />
          <Segment value="calendar" icon={<CalendarDays />} aria-label="Calendar" />
          <Segment value="map" icon={<Map />} aria-label="Map" />
        </SegmentedControl>
      </Demo>
      <Demo title="Changing segments">
        <Button onPress={() => setMore((now) => !now)}>Add or remove a segment</Button>
        <SegmentedControl aria-label="Span" defaultValue="day">
          <Segment value="day">Day</Segment>
          <Segment value="week">{more ? 'Working week' : 'Week'}</Segment>
          {more ? <Segment value="year">Year</Segment> : null}
        </SegmentedControl>
      </Demo>
    </Screen>
  );
}
