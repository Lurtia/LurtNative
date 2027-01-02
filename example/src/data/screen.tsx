import { Heading, IconButton, List, ListItem, ListSection } from '@lurtia/lurt-native';
import { ChevronLeft, X } from 'lucide-react-native';
import { useEffect, useState, type ComponentType } from 'react';
import { BackHandler, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Carousels } from './carousels';
import { DataTables } from './data-tables';
import { Accordions, Collapsibles } from './disclosure';
import { EventCalendars } from './event-calendars';
import { FilterBars } from './filtering';
import { Lists, SwipeableRows } from './lists';
import { VirtualLists } from './long-list';
import { Avatars, Dividers, Tags } from './marks';
import { ReactionsDemo } from './reacting';
import { ScrollAreas } from './scrolling';
import { LongSortableList, SortableLists } from './sorting';
import { Tables } from './tables';

interface Entry {
  title: string;
  demo: ComponentType;
  /** It scrolls by itself. */
  full?: boolean;
}

const demos: Record<string, Entry> = {
  avatar: { title: 'Avatar', demo: Avatars },
  tag: { title: 'Tag', demo: Tags },
  divider: { title: 'Divider and ColorDot', demo: Dividers },
  accordion: { title: 'Accordion', demo: Accordions },
  collapsible: { title: 'Collapsible', demo: Collapsibles },
  list: { title: 'List and ListItem', demo: Lists },
  'swipeable-row': { title: 'SwipeableRow', demo: SwipeableRows },
  'scroll-area': { title: 'ScrollArea', demo: ScrollAreas },
  carousel: { title: 'Carousel', demo: Carousels },
  reactions: { title: 'Reactions', demo: ReactionsDemo },
  'filter-bar': { title: 'FilterBar', demo: FilterBars },
  'virtual-list': { title: 'VirtualList', demo: VirtualLists, full: true },
  table: { title: 'Table', demo: Tables },
  'data-table': { title: 'DataTable', demo: DataTables },
  'event-calendar': { title: 'EventCalendar', demo: EventCalendars },
  'sortable-list': { title: 'SortableList', demo: SortableLists },
  'sortable-scroll': { title: 'SortableList that scrolls', demo: LongSortableList, full: true },
};

/** The demos of the data components: a list of them, and each on a screen of its own. */
export function DataScreen({ section, onClose }: { section?: string; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [chosen, setChosen] = useState(section);
  const [linked, setLinked] = useState(section);
  if (linked !== section) {
    setLinked(section);
    setChosen(section);
  }
  const entry = chosen === undefined ? undefined : demos[chosen];
  const Body = entry?.demo;

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (chosen === undefined) onClose();
      else setChosen(undefined);
      return true;
    });
    return () => back.remove();
  }, [chosen, onClose]);

  const content = (
    <View
      className={
        entry?.full ? 'w-full max-w-3xl flex-1 self-center' : 'w-full max-w-3xl gap-6 self-center'
      }
    >
      {Body ? (
        <Body />
      ) : (
        <List>
          <ListSection>
            {Object.entries(demos).map(([name, { title }]) => (
              <ListItem key={name} title={title} onPress={() => setChosen(name)} />
            ))}
          </ListSection>
        </List>
      )}
    </View>
  );
  const padding = {
    paddingBottom: insets.bottom + 32,
    paddingLeft: insets.left + 16,
    paddingRight: insets.right + 16,
  };

  return (
    <View className="flex-1" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center gap-2 px-4 pb-3">
        {entry ? (
          <IconButton
            variant="ghost-neutral"
            size="md"
            aria-label="Back"
            onPress={() => setChosen(undefined)}
          >
            <ChevronLeft />
          </IconButton>
        ) : null}
        <Heading level="h3" className="min-w-0 flex-1">
          {entry?.title ?? 'Data'}
        </Heading>
        <IconButton variant="secondary" size="md" aria-label="Close" onPress={onClose}>
          <X />
        </IconButton>
      </View>
      {entry?.full ? (
        <View className="flex-1" style={padding}>
          {content}
        </View>
      ) : (
        <ScrollView
          key={chosen ?? 'menu'}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={padding}
        >
          {content}
        </ScrollView>
      )}
    </View>
  );
}
