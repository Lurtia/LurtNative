import {
  AppBar,
  AppBarLargeTitle,
  Card,
  FloatingActionButton,
  IconButton,
  Text,
  useAppBarScroll,
} from '@lurtia/lurt-native';
import { Bell, BellOff, SquarePen } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedReaction } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export function AppBarScreen({ onBack }: { onBack: () => void }) {
  const scroll = useAppBarScroll();
  const { offset } = scroll;
  const [muted, setMuted] = useState(false);
  const [folded, setFolded] = useState(false);

  useAnimatedReaction(
    () => offset.get() > 40,
    (now, before) => {
      if (now !== before) scheduleOnRN(setFolded, now);
    },
  );

  return (
    <View className="flex-1 bg-bg">
      <AppBar
        title="Inbox"
        large
        scroll={scroll}
        onBack={onBack}
        actions={
          <IconButton
            variant="ghost-neutral"
            size="md"
            aria-label={muted ? 'Unmute' : 'Mute'}
            onPress={() => setMuted(!muted)}
          >
            {muted ? <BellOff /> : <Bell />}
          </IconButton>
        }
      />
      <Animated.ScrollView
        onScroll={scroll.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120, gap: 8 }}
      >
        <AppBarLargeTitle description={muted ? 'Muted' : '3 unread'} scroll={scroll}>
          Inbox
        </AppBarLargeTitle>
        {Array.from({ length: 16 }, (_, index) => (
          <Card key={index}>
            <Text size="md">{`Message ${index + 1}`}</Text>
          </Card>
        ))}
      </Animated.ScrollView>
      <FloatingActionButton icon={<SquarePen />} label="Compose" extended={!folded} />
    </View>
  );
}
