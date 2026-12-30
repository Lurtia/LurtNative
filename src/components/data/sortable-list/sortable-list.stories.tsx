import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Avatar } from '../avatar';
import { Badge } from '../badge';
import { SortableItem } from './sortable-item';
import { SortableList } from './sortable-list';

const tasks = [
  { id: 'design', title: 'Design the login screen' },
  { id: 'notes', title: 'Write release notes' },
  { id: 'upload', title: 'Fix upload progress' },
  { id: 'tokens', title: 'Review colour tokens' },
];

const rows = (items: typeof tasks) =>
  items.map((task) => (
    <SortableItem key={task.id} value={task.id} label={task.title}>
      {task.title}
    </SortableItem>
  ));

const meta = { title: 'Data/SortableList' } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: () => <SortableList aria-label="Tasks">{rows(tasks)}</SortableList>,
};

/** Rows of any height and content. */
export const RichRows: Story = {
  render: () => (
    <SortableList aria-label="People">
      <SortableItem value="ada" label="Ada Lovelace">
        <Avatar initials="AL" />
        <Text size="sm" weight="medium" className="flex-1">
          Ada Lovelace
        </Text>
        <Badge tone="accent">Owner</Badge>
      </SortableItem>
      <SortableItem value="grace" label="Grace Hopper">
        <Avatar initials="GH" />
        <View className="min-w-0 flex-1">
          <Text size="sm" weight="medium">
            Grace Hopper
          </Text>
          <Text size="xs" tone="muted">
            Wrote the first compiler, and a great many notes about it that run over several lines
          </Text>
        </View>
      </SortableItem>
      <SortableItem value="alan" disabled label="Alan Turing">
        <Avatar initials="AT" />
        <Text size="sm" weight="medium" className="flex-1">
          Alan Turing, who stays put
        </Text>
      </SortableItem>
    </SortableList>
  ),
};

function Controlled() {
  const [items, setItems] = useState(tasks);
  const [order, setOrder] = useState(tasks.map((task) => task.id));
  const extra = { id: 'sprint', title: 'Plan the next sprint' };
  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        <Button
          size="md"
          variant="secondary"
          onPress={() =>
            setItems((all) =>
              all.some((task) => task.id === extra.id)
                ? all.filter((task) => task.id !== extra.id)
                : [...all, extra],
            )
          }
        >
          Toggle item
        </Button>
        <Button size="md" variant="secondary" onPress={() => setOrder((ids) => [...ids].reverse())}>
          Reverse
        </Button>
      </View>
      <SortableList aria-label="Tasks" value={order} onValueChange={setOrder}>
        {rows(items)}
      </SortableList>
      <Text size="sm" tone="muted">
        {order.join(', ')}
      </Text>
    </View>
  );
}

export const Motion: Story = { render: () => <Controlled /> };

function Long() {
  const scroll = useAnimatedRef<Animated.ScrollView>();
  return (
    <Animated.ScrollView ref={scroll} className="h-80">
      <SortableList aria-label="Items" scrollRef={scroll}>
        {Array.from({ length: 30 }, (_, index) => (
          <SortableItem key={index} value={`${index}`} label={`Item ${index + 1}`}>
            Item {index + 1}
          </SortableItem>
        ))}
      </SortableList>
    </Animated.ScrollView>
  );
}

/** More items than fit: dragging near an edge scrolls. */
export const Scrolling: Story = { render: () => <Long /> };
