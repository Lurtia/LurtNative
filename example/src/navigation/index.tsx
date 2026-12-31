import { Button, Card, Heading } from '@lurtia/lurt-native';
import { useEffect, type ComponentType, type ReactNode } from 'react';
import { BackHandler, View } from 'react-native';

import { Transition } from '../transition';
import { AppBarScreen } from './app-bar-screen';
import { BottomScreen } from './bottom-screen';
import { KeyboardScreen } from './keyboard-screen';
import { LayoutScreen } from './layout-screen';
import { RefreshScreen } from './refresh-screen';
import { create } from './store';
import { SegmentedScreen } from './segmented-screen';
import { SidebarScreen } from './sidebar-screen';
import { SplitScreen } from './split-screen';
import { TabsScreen } from './tabs-screen';
import { TrailScreen } from './trail-screen';

const screens: Record<string, ComponentType<{ onBack: () => void }>> = {
  tabs: TabsScreen,
  segmented: SegmentedScreen,
  bottom: BottomScreen,
  sidebar: SidebarScreen,
  trail: TrailScreen,
  layout: LayoutScreen,
  keyboard: KeyboardScreen,
  refresh: RefreshScreen,
  appbar: AppBarScreen,
  split: SplitScreen,
};

const titles: Record<string, string> = {
  tabs: 'Tabs',
  segmented: 'SegmentedControl',
  bottom: 'BottomNavigation',
  sidebar: 'Sidebar',
  trail: 'Breadcrumbs, Pagination',
  layout: 'Stack, Grid, Container',
  keyboard: 'SafeArea, keyboard',
  refresh: 'PullToRefresh',
  appbar: 'AppBar, FloatingActionButton',
  split: 'SplitView',
};

const current = create<string | null>(null);

/** The buttons of the showcase that open the navigation and layout screens. */
export function NavigationEntry() {
  return (
    <View className="w-full max-w-5xl gap-3 self-center pt-6">
      <Heading level="h5">Navigation and layout</Heading>
      <Card className="flex-row flex-wrap gap-2">
        {Object.keys(screens).map((name) => (
          <Button key={name} size="md" variant="secondary" onPress={() => current.set(name)}>
            {titles[name]}
          </Button>
        ))}
      </Card>
    </View>
  );
}

/**
 * Draws the chosen screen in place of the showcase. A link opens one too:
 * `lurtnative://showcase?open=nav-tabs`.
 */
export function NavigationHost({ open, children }: { open?: string; children: ReactNode }) {
  const chosen = current.use();
  const linked = open?.startsWith('nav-') ? open.slice(4) : null;
  useEffect(() => {
    if (linked) current.set(linked);
  }, [linked]);
  const close = () => current.set(null);

  useEffect(() => {
    if (!chosen) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      current.set(null);
      return true;
    });
    return () => back.remove();
  }, [chosen]);

  const Shown = chosen ? screens[chosen] : undefined;
  return (
    <Transition name={chosen ?? 'showcase'}>
      {Shown ? <Shown onBack={close} /> : children}
    </Transition>
  );
}
