import {
  Badge,
  Button,
  ListItem,
  Text,
  VirtualList,
  type VirtualListActions,
} from '@lurtia/lurt-native';
import { useRef, useState } from 'react';
import { View } from 'react-native';

interface Issue {
  id: string;
  title: string;
}

const verbs = ['Fix', 'Add', 'Review', 'Polish', 'Test', 'Document'];
const things = ['the sign-in form', 'dark mode', 'the export', 'search results', 'billing emails'];

const issue = (number: number): Issue => ({
  id: `WEB-${number}`,
  title: `${verbs[number % verbs.length]} ${things[number % things.length]}`,
});

export function VirtualLists() {
  const [items, setItems] = useState(() =>
    Array.from({ length: 2000 }, (_, index) => issue(index + 1)),
  );
  const next = useRef(2001);
  const actions = useRef<VirtualListActions>(null);
  return (
    <View className="flex-1 gap-3">
      <View className="flex-row flex-wrap gap-2">
        <Button
          size="md"
          variant="secondary"
          onPress={() => {
            setItems([issue(next.current++), ...items]);
            actions.current?.scrollToIndex(0);
          }}
        >
          Add
        </Button>
        <Button size="md" variant="secondary" onPress={() => setItems(items.slice(1))}>
          Remove
        </Button>
        <Button size="md" variant="secondary" onPress={() => setItems([...items].reverse())}>
          Reverse
        </Button>
        <Button size="md" variant="ghost" onPress={() => actions.current?.scrollToIndex(1499)}>
          Go to 1500
        </Button>
      </View>
      <VirtualList
        aria-label="Issues"
        className="flex-1"
        items={items}
        getKey={(item) => item.id}
        actionsRef={actions}
        itemSize={68}
        header={
          <Text size="sm" tone="muted" className="px-4 py-2">
            {items.length} issues
          </Text>
        }
        empty={<Text tone="muted">No issues.</Text>}
        renderItem={(item) => (
          <View className="h-17 justify-center rounded-md bg-row">
            <ListItem
              title={item.title}
              description={item.id}
              trailing={<Badge tone="neutral">Todo</Badge>}
            />
          </View>
        )}
      />
    </View>
  );
}
