import { Avatar, Badge, Button, SortableItem, SortableList, Text } from '@lurtia/lurt-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { Demo, Row } from './demo';

const tasks = [
  { id: 'design', title: 'Design the login screen' },
  { id: 'notes', title: 'Write release notes' },
  { id: 'upload', title: 'Fix upload progress' },
  { id: 'tokens', title: 'Review colour tokens' },
];
const extra = { id: 'sprint', title: 'Plan the next sprint' };

export function SortableLists() {
  const [items, setItems] = useState(tasks);
  const [order, setOrder] = useState(tasks.map((task) => task.id));
  return (
    <>
      <Demo title="Tasks">
        <Row>
          <Button
            size="md"
            variant="secondary"
            onPress={() =>
              setItems((all) =>
                all.includes(extra) ? all.filter((task) => task !== extra) : [...all, extra],
              )
            }
          >
            Toggle item
          </Button>
          <Button
            size="md"
            variant="secondary"
            onPress={() => setOrder((ids) => [...ids].reverse())}
          >
            Reverse
          </Button>
        </Row>
        <SortableList aria-label="Tasks" value={order} onValueChange={setOrder}>
          {items.map((task) => (
            <SortableItem key={task.id} value={task.id} label={task.title}>
              {task.title}
            </SortableItem>
          ))}
        </SortableList>
      </Demo>
      <Demo title="Rich rows">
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
                Wrote the first compiler, and a great many notes about it
              </Text>
            </View>
          </SortableItem>
          <SortableItem value="alan" label="Alan Turing" disabled>
            <Avatar initials="AT" />
            <Text size="sm" weight="medium" className="flex-1">
              Alan Turing, who stays put
            </Text>
          </SortableItem>
        </SortableList>
      </Demo>
    </>
  );
}

/** More items than fit: a drag near an edge scrolls. */
export function LongSortableList() {
  const scroll = useAnimatedRef<Animated.ScrollView>();
  return (
    <Animated.ScrollView ref={scroll} className="flex-1">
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
