import { fireEvent, render, screen } from '@testing-library/react-native';
import { House, Plus } from 'lucide-react-native';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Badge } from './data/badge/badge';
import { FilterChip } from './data/filter-bar/filter-chip';
import { ChoiceChip } from './data/tag/choice-chip';
import { Tag } from './data/tag/tag';
import { Calendar } from './forms/date-picker/calendar';
import { InputAddon } from './forms/input-group/input-addon';
import { InputGroup } from './forms/input-group/input-group';
import {
  BottomNavigation,
  BottomNavigationItem,
} from './navigation/bottom-navigation/bottom-navigation';
import { FloatingActionButton } from './navigation/floating-action-button/floating-action-button';
import { Pagination } from './navigation/pagination/pagination';
import { Sidebar, SidebarItem, SidebarNav } from './navigation/sidebar/sidebar';
import { Tab, Tabs, TabsList } from './navigation/tabs/tabs';
import { Markdown } from './typography/markdown/markdown';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 390, height: 800, scale: 3, fontScale: 2 }),
}));

/** A box with a fixed height cuts off text that the reader has made larger. */
const grows = (className: string) => {
  expect(className).toMatch(/(^| )min-h-/);
  expect(className).not.toMatch(/(^| )h-[\d[]/);
};

test('badges, tags and chips grow with their labels', async () => {
  await render(
    <>
      <Badge testID="badge">Done</Badge>
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Tag key={size} testID={`tag-${size}`} size={size}>
          Design
        </Tag>
      ))}
      <ChoiceChip testID="choice">Mine</ChoiceChip>
      <FilterChip label="Status" />
    </>,
  );

  for (const id of ['badge', 'tag-sm', 'tag-md', 'tag-lg', 'choice']) {
    grows(screen.getByTestId(id).props.className);
  }
  grows(screen.getByRole('button', { name: 'Status' }).parent!.props.className);
});

test.each(['pill', 'underline'] as const)('%s tabs grow with their labels', async (variant) => {
  await render(
    <Tabs variant={variant}>
      <TabsList aria-label="Views">
        <Tab value="one">Overview</Tab>
      </TabsList>
    </Tabs>,
  );

  grows(screen.getByRole('button', { name: 'Overview' }).props.className);
});

test('an addon and the room for it grow with its text', async () => {
  await render(
    <InputGroup
      aria-label="Website"
      leadingAddon={<InputAddon testID="addon">https://</InputAddon>}
    />,
  );

  const addon = screen.getByTestId('addon');
  grows(addon.props.className);
  let slot = addon.parent;
  while (slot && !String(slot.props.className).includes('shrink-0 flex-row')) slot = slot.parent;
  grows(slot!.props.className);
});

test('text in a square or a bar of a set size stops growing where it would be cut', async () => {
  await render(
    <GestureHandlerRootView>
      <Pagination count={3} />
      <BottomNavigation>
        <BottomNavigationItem icon={<House />}>Home</BottomNavigationItem>
      </BottomNavigation>
      <FloatingActionButton icon={<Plus />} label="Create" />
      <Calendar />
    </GestureHandlerRootView>,
  );

  const capped = (name: string | RegExp) => {
    const texts = screen.getAllByText(name, { includeHiddenElements: true });
    for (const text of texts) expect(text.props.maxFontSizeMultiplier).toBeLessThanOrEqual(1.4);
  };
  capped('2');
  capped('Home');
  capped('Create');
  capped(/^[A-Z][a-z]+ \d{4}$/);
});

test('a long page number grows only as far as its square', async () => {
  await render(<Pagination testID="pager" count={1200} defaultPage={600} />);
  // As on a phone, where nine squares share this.
  await fireEvent(screen.getByTestId('pager'), 'layout', {
    nativeEvent: { layout: { width: 300 } },
  });

  const number = screen.getByText('600', { includeHiddenElements: true });
  expect(number.props.maxFontSizeMultiplier).toBe(1);
});

test('a row of the sidebar grows with what it holds', async () => {
  await render(
    <Sidebar aria-label="Main">
      <SidebarNav>
        <SidebarItem badge={<Badge testID="count">3</Badge>}>Inbox</SidebarItem>
      </SidebarNav>
    </Sidebar>,
  );

  let row = screen.getByTestId('count').parent;
  while (row && !String(row.props.className).includes('flex-1 flex-row')) row = row.parent;
  grows(row!.props.className);
});

test('the numbers of a list keep room for larger text', async () => {
  await render(<Markdown>{'1. One\n2. Two'}</Markdown>);

  const marker = screen.getByText('1.').parent!;
  expect(StyleSheet.flatten(marker.props.style).width).toBe(12 + 9 * 2);
});
