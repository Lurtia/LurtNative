import {
  Card,
  Heading,
  IconButton,
  PullToRefresh,
  SafeArea,
  Stack,
  StackItem,
  Text,
} from '@lurtia/lurt-native';
import { ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

export function RefreshScreen({ onBack }: { onBack: () => void }) {
  const [loads, setLoads] = useState(0);
  return (
    <SafeArea edges={['top', 'left', 'right']}>
      <View className="flex-row items-center gap-3 p-4">
        <IconButton variant="secondary" aria-label="Back" onPress={onBack}>
          <ArrowLeft />
        </IconButton>
        <Heading level="h4">PullToRefresh</Heading>
      </View>
      <PullToRefresh
        onRefresh={async () => {
          await new Promise((resolve) => setTimeout(resolve, 1500));
          setLoads((now) => now + 1);
        }}
      >
        <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
          <Text size="md" tone="muted">{`Pull down to load again. Loaded ${loads} times.`}</Text>
          <Stack gap={8}>
            {Array.from({ length: 20 }, (_, index) => 20 - index + loads).map((number) => (
              <StackItem key={number}>
                <Card>
                  <Text size="md">{`Message ${number}`}</Text>
                </Card>
              </StackItem>
            ))}
          </Stack>
        </ScrollView>
      </PullToRefresh>
    </SafeArea>
  );
}
