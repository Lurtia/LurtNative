import type { Meta, StoryObj } from '@storybook/react-native';
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Badge } from '../badge';
import { VirtualList, type VirtualListActions } from './virtual-list';

interface Issue {
  id: string;
  title: string;
  status: 'Todo' | 'In progress' | 'Done';
}

const verbs = ['Fix', 'Add', 'Review', 'Polish', 'Test', 'Document'];
const things = ['the sign-in form', 'dark mode', 'the export', 'search results', 'billing emails'];
const tones = { Todo: 'neutral', 'In progress': 'warning', Done: 'success' } as const;

const issue = (number: number): Issue => ({
  id: `WEB-${number}`,
  title: `${verbs[number % verbs.length]} ${things[number % things.length]}`,
  status: (['Todo', 'In progress', 'Done'] as const)[number % 3]!,
});

const issuesOf = (count: number) => Array.from({ length: count }, (_, index) => issue(index + 1));

function Line({ issue: { id, title, status }, onPress }: { issue: Issue; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-3 rounded-md bg-row px-4 active:bg-row-hover"
    >
      <Text size="sm" tone="muted" className="w-20">
        {id}
      </Text>
      <Text size="sm" numberOfLines={1} className="min-w-0 flex-1">
        {title}
      </Text>
      <Badge tone={tones[status]}>{status}</Badge>
    </Pressable>
  );
}

const meta = { title: 'Data/VirtualList' } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Playground() {
  const [items] = useState(() => issuesOf(10_000));
  const [opened, setOpened] = useState('');
  return (
    <View className="gap-3">
      <VirtualList
        aria-label="Issues"
        className="h-96"
        items={items}
        getKey={(item) => item.id}
        onAction={(item) => setOpened(item.id)}
        renderItem={(item, row) => <Line issue={item} {...row} />}
      />
      <Text size="sm" tone="muted">
        {opened ? `Opened ${opened}` : 'Press a row to open it'}
      </Text>
    </View>
  );
}

export const TenThousandRows: Story = { render: () => <Playground /> };

function Changing() {
  const [items, setItems] = useState(() => issuesOf(30));
  const next = useRef(31);
  const actions = useRef<VirtualListActions>(null);
  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        <Button
          size="md"
          variant="secondary"
          onPress={() => setItems([issue(next.current++), ...items])}
        >
          Add
        </Button>
        <Button size="md" variant="secondary" onPress={() => setItems(items.slice(1))}>
          Remove
        </Button>
        <Button size="md" variant="secondary" onPress={() => setItems([...items].reverse())}>
          Reverse
        </Button>
        <Button
          size="md"
          variant="ghost"
          onPress={() => actions.current?.scrollToIndex(items.length - 1)}
        >
          To the end
        </Button>
      </View>
      <VirtualList
        aria-label="Issues"
        className="h-96"
        items={items}
        getKey={(item) => item.id}
        actionsRef={actions}
        empty={<Text tone="muted">No issues.</Text>}
        renderItem={(item) => <Line issue={item} />}
      />
    </View>
  );
}

export const Motion: Story = { render: () => <Changing /> };
