import {
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  Button,
  IconButton,
  Heading,
  Text,
  type BottomNavigationProps,
} from '@lurtia/lurt-native';
import { ArrowLeft, Bell, Camera, Folder, House, Plus, User } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const places = [
  ['Home', House],
  ['Projects', Folder],
  ['Alerts', Bell],
  ['Profile', User],
] as const;

function Bar({
  items = 4,
  ...props
}: Omit<BottomNavigationProps, 'children'> & { items?: number }) {
  return (
    <BottomNavigation {...props}>
      {places.slice(0, items).map(([name, Icon]) => (
        <BottomNavigationItem key={name} icon={<Icon />}>
          {name}
        </BottomNavigationItem>
      ))}
    </BottomNavigation>
  );
}

export function BottomScreen({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState('Home');
  const [items, setItems] = useState(3);
  const [action, setAction] = useState(true);
  return (
    <View className="flex-1" style={{ paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 24 }}
        className="flex-1"
      >
        <View className="flex-row items-center gap-3">
          <IconButton variant="secondary" aria-label="Back" onPress={onBack}>
            <ArrowLeft />
          </IconButton>
          <Heading level="h3" className="min-w-0 flex-1">
            BottomNavigation
          </Heading>
        </View>
        <Text size="md" tone="muted">{`You are on ${page}`}</Text>
        <Bar value={page} onValueChange={setPage} items={items} />
        <Bar value={page} onValueChange={setPage} items={items} shape="full" />
        <Bar value={page} onValueChange={setPage} items={items} variant="dock" />
        <View className="flex-row flex-wrap gap-2">
          <Button variant="secondary" onPress={() => setItems((now) => (now === 3 ? 4 : 3))}>
            Destinations
          </Button>
          <Button variant="secondary" onPress={() => setAction((now) => !now)}>
            Action
          </Button>
        </View>
        <Bar
          value={page}
          onValueChange={setPage}
          items={items}
          action={
            action ? (
              <BottomNavigationAction aria-label={page === 'Home' ? 'New task' : 'Take a photo'}>
                {page === 'Home' ? <Plus /> : <Camera />}
              </BottomNavigationAction>
            ) : null
          }
        />
      </ScrollView>
      <Bar value={page} onValueChange={setPage} items={items} variant="line" />
    </View>
  );
}
