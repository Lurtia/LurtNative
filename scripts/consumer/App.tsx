// Each face from its own path: the root of these packages brings all of them.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import {
  Button,
  LurtProvider,
  SafeArea,
  Select,
  Sheet,
  SheetClose,
  SheetContent,
  SheetTrigger,
  Slider,
  SwipeableRow,
  ListItem,
  List,
  Text,
  useToastManager,
} from '@lurtia/lurt-native';
import { useFonts } from 'expo-font';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import './global.css';

function Demo() {
  const toasts = useToastManager();
  const [volume, setVolume] = useState(20);
  const [deleted, setDeleted] = useState(false);
  return (
    <ScrollView contentContainerClassName="gap-4 p-4">
      <Button onPress={() => toasts.add({ type: 'success', title: 'Saved' })}>Save</Button>
      <Slider label="Volume" value={volume} onValueChange={(next) => setVolume(next as number)} />
      <Text>Volume is {volume}</Text>
      <List aria-label="Files">
        <SwipeableRow
          trailingActions={[
            { label: 'Delete', destructive: true, onPress: () => setDeleted(true) },
          ]}
        >
          <ListItem title={deleted ? 'Deleted' : 'Report'} />
        </SwipeableRow>
      </List>
      <Sheet>
        <SheetTrigger render={<Button />}>Share</SheetTrigger>
        <SheetContent
          title="Share project"
          actions={<SheetClose render={<Button variant="ghost" />}>Cancel</SheetClose>}
        >
          <Select
            label="Role"
            options={[
              { value: 'view', label: 'Can view' },
              { value: 'edit', label: 'Can edit' },
            ]}
          />
        </SheetContent>
      </Sheet>
    </ScrollView>
  );
}

export default function App() {
  const [loaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
    'JetBrainsMono-Regular': JetBrainsMono_400Regular,
  });
  if (!loaded) return null;

  return (
    <LurtProvider toast={{ position: 'bottom-center' }}>
      <SafeArea className="bg-bg">
        <Demo />
      </SafeArea>
    </LurtProvider>
  );
}
