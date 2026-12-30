import {
  AppBar,
  Button,
  SplitView,
  SplitViewDetail,
  SplitViewPrimary,
  Text,
  useSplitView,
} from '@lurtia/lurt-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

const people = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Barbara Liskov', 'Edsger Dijkstra'];

function Detail({ name }: { name?: string }) {
  const { narrow, setOpen } = useSplitView();
  return (
    <View className="flex-1">
      <AppBar title={name ?? 'Messages'} onBack={narrow ? () => setOpen(false) : undefined} />
      <View className="p-4">
        <Text size="md" tone="muted">
          {name ? `What ${name} wrote to you.` : 'Pick a name from the list.'}
        </Text>
      </View>
    </View>
  );
}

export function SplitScreen({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState<string>();
  return (
    <SplitView open={name !== undefined} onOpenChange={(open) => !open && setName(undefined)}>
      <SplitViewPrimary>
        <AppBar title="SplitView" onBack={onBack} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
          {people.map((person) => (
            <Button
              key={person}
              size="lg"
              variant={person === name ? 'soft' : 'secondary'}
              onPress={() => setName(person)}
            >
              {person}
            </Button>
          ))}
        </ScrollView>
      </SplitViewPrimary>
      <SplitViewDetail contentKey={name}>
        <Detail name={name} />
      </SplitViewDetail>
    </SplitView>
  );
}
