import type { Meta, StoryObj } from '@storybook/react-native';
import { Archive, Flag, MailOpen, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { ListItem, ListSection } from '../list';
import { SwipeableRow } from './swipeable-row';

const mail = [
  ['anna', 'Anna Kowalska', 'The plan for next week'],
  ['marek', 'Marek Nowak', 'Invoice 24/07'],
  ['julia', 'Julia Sikora', 'New mockups are ready'],
] as const;

function Inbox({ fullSwipe = true }: { fullSwipe?: boolean }) {
  const [gone, setGone] = useState<string[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const remove = (id: string) => setGone((all) => [...all, id]);
  return (
    <View className="gap-4">
      <ListSection title="Inbox">
        {mail
          .filter(([id]) => !gone.includes(id))
          .map(([id, name, subject]) => (
            <SwipeableRow
              key={id}
              fullSwipe={fullSwipe}
              leadingActions={[
                {
                  label: read.includes(id) ? 'Unread' : 'Read',
                  icon: <MailOpen />,
                  tone: 'accent',
                  onPress: () =>
                    setRead((all) =>
                      all.includes(id) ? all.filter((each) => each !== id) : [...all, id],
                    ),
                },
              ]}
              trailingActions={[
                { label: 'Delete', icon: <Trash2 />, destructive: true, onPress: () => remove(id) },
                { label: 'Flag', icon: <Flag />, tone: 'warning', onPress: () => {} },
                { label: 'Archive', icon: <Archive />, onPress: () => remove(id) },
              ]}
            >
              <ListItem
                title={name}
                description={subject}
                value={read.includes(id) ? '' : 'New'}
                onPress={() => {}}
              />
            </SwipeableRow>
          ))}
      </ListSection>
      <Button variant="secondary" onPress={() => setGone([])}>
        Bring them back
      </Button>
    </View>
  );
}

const meta = {
  title: 'Data/SwipeableRow',
  component: SwipeableRow,
  args: { fullSwipe: true, children: null },
  render: ({ fullSwipe }) => <Inbox fullSwipe={fullSwipe ?? true} />,
} satisfies Meta<typeof SwipeableRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
