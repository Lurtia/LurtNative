import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, type ReactElement, type Ref } from 'react';
import { StyleSheet, Text as NativeText } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import * as Lurt from '..';
import { Markdown, MarkdownLink } from '../markdown';

// Every component that draws a view takes a `style` and a `ref` for it, as in
// the web library. These run what they do; the type check holds the props, which
// is why each case names the two rather than spreading them.

const mark = { marginTop: 7.25 };

/** `any` of a ref: each case gives it to a view, a text or a list. */
type Handle = Ref<never>;
type Draw = (props: { ref: Handle; style: typeof mark }) => ReactElement;

const data = [{ label: 'Jan', values: { sales: 3 } }];
const series = [{ key: 'sales', label: 'Sales' }];
const points = [{ key: 'a', x: 1, y: 2, label: 'A' }];

const table = (body: ReactElement) => <Lurt.Table aria-label="Members">{body}</Lurt.Table>;
const rows = (row: ReactElement) => table(<Lurt.TableBody>{row}</Lurt.TableBody>);
const cell = (content: ReactElement) => rows(<Lurt.TableRow>{content}</Lurt.TableRow>);

const cases: Record<string, Draw> = {
  Accordion: (p) => <Lurt.Accordion ref={p.ref} style={p.style} />,
  Avatar: (p) => <Lurt.Avatar ref={p.ref} style={p.style} />,
  AvatarGroup: (p) => <Lurt.AvatarGroup ref={p.ref} style={p.style} />,
  Badge: (p) => (
    <Lurt.Badge ref={p.ref} style={p.style}>
      Done
    </Lurt.Badge>
  ),
  Card: (p) => <Lurt.Card ref={p.ref} style={p.style} />,
  Carousel: (p) => <Lurt.Carousel ref={p.ref} style={p.style} aria-label="Photos" />,
  CarouselSlide: (p) => (
    <Lurt.Carousel aria-label="Photos">
      <Lurt.CarouselSlide ref={p.ref} style={p.style} />
    </Lurt.Carousel>
  ),
  Collapsible: (p) => <Lurt.Collapsible ref={p.ref} style={p.style} />,
  ColorDot: (p) => <Lurt.ColorDot ref={p.ref} style={p.style} />,
  Divider: (p) => <Lurt.Divider ref={p.ref} style={p.style} />,
  ListSection: (p) => <Lurt.ListSection ref={p.ref} style={p.style} />,
  Reactions: (p) => <Lurt.Reactions ref={p.ref} style={p.style} />,
  ScrollArea: (p) => <Lurt.ScrollArea ref={p.ref} style={p.style} />,
  SwipeableRow: (p) => (
    <Lurt.SwipeableRow ref={p.ref} style={p.style}>
      <NativeText>Row</NativeText>
    </Lurt.SwipeableRow>
  ),
  Tag: (p) => (
    <Lurt.Tag ref={p.ref} style={p.style}>
      Design
    </Lurt.Tag>
  ),
  TagGroup: (p) => <Lurt.TagGroup ref={p.ref} style={p.style} />,
  PersonTag: (p) => <Lurt.PersonTag ref={p.ref} style={p.style} name="Ada" />,
  Text: (p) => (
    <Lurt.Text ref={p.ref} style={p.style}>
      Text
    </Lurt.Text>
  ),
  Heading: (p) => (
    <Lurt.Heading ref={p.ref} style={p.style}>
      Title
    </Lurt.Heading>
  ),
  Alert: (p) => <Lurt.Alert ref={p.ref} style={p.style} title="Saved" />,
  EmptyState: (p) => <Lurt.EmptyState ref={p.ref} style={p.style} />,
  ProgressBar: (p) => <Lurt.ProgressBar ref={p.ref} style={p.style} aria-label="Upload" />,
  ProgressCircle: (p) => <Lurt.ProgressCircle ref={p.ref} style={p.style} aria-label="Upload" />,
  Skeleton: (p) => <Lurt.Skeleton ref={p.ref} style={p.style} />,
  SkeletonContent: (p) => (
    <Lurt.SkeletonContent ref={p.ref} style={p.style} loading={false} skeleton={null} />
  ),
  Spinner: (p) => <Lurt.Spinner ref={p.ref} style={p.style} />,
  KeyboardAwareScrollView: (p) => <Lurt.KeyboardAwareScrollView ref={p.ref} style={p.style} />,
  AccordionItem: (p) => (
    <Lurt.Accordion>
      <Lurt.AccordionItem ref={p.ref} style={p.style} value="one" title="One">
        Body
      </Lurt.AccordionItem>
    </Lurt.Accordion>
  ),
  CardActions: (p) => <Lurt.CardActions ref={p.ref} style={p.style} />,
  CardTitle: (p) => (
    <Lurt.CardTitle ref={p.ref} style={p.style}>
      Title
    </Lurt.CardTitle>
  ),
  CardDescription: (p) => (
    <Lurt.CardDescription ref={p.ref} style={p.style}>
      Text
    </Lurt.CardDescription>
  ),
  BarChart: (p) => (
    <Lurt.BarChart ref={p.ref} style={p.style} aria-label="Sales" data={data} series={series} />
  ),
  LineChart: (p) => (
    <Lurt.LineChart ref={p.ref} style={p.style} aria-label="Sales" data={data} series={series} />
  ),
  ScatterChart: (p) => (
    <Lurt.ScatterChart ref={p.ref} style={p.style} aria-label="Sales" points={points} />
  ),
  CodeBlock: (p) => <Lurt.CodeBlock ref={p.ref} style={p.style} code="const a = 1;" />,
  CollapsibleTrigger: (p) => (
    <Lurt.Collapsible>
      <Lurt.CollapsibleTrigger ref={p.ref} style={p.style}>
        More
      </Lurt.CollapsibleTrigger>
    </Lurt.Collapsible>
  ),
  CollapsiblePanel: (p) => (
    <Lurt.Collapsible defaultOpen>
      <Lurt.CollapsiblePanel ref={p.ref} style={p.style}>
        Body
      </Lurt.CollapsiblePanel>
    </Lurt.Collapsible>
  ),
  EmojiPicker: (p) => <Lurt.EmojiPicker ref={p.ref} style={p.style} />,
  FilterBar: (p) => <Lurt.FilterBar ref={p.ref} style={p.style} fields={[]} />,
  FilterChip: (p) => <Lurt.FilterChip ref={p.ref} style={p.style} label="Status" />,
  List: (p) => <Lurt.List ref={p.ref} style={p.style} />,
  ListItem: (p) => <Lurt.ListItem ref={p.ref} style={p.style} title="Item" />,
  'ListItem that can be pressed': (p) => (
    <Lurt.ListItem ref={p.ref} style={p.style} title="Item" onPress={() => {}} />
  ),
  ChoiceChip: (p) => (
    <Lurt.ChoiceChip ref={p.ref} style={p.style}>
      Mine
    </Lurt.ChoiceChip>
  ),
  SortableList: (p) => <Lurt.SortableList ref={p.ref} style={p.style} />,
  SortableItem: (p) => (
    <Lurt.SortableList>
      <Lurt.SortableItem ref={p.ref} style={p.style} value="one" label="One">
        <NativeText>One</NativeText>
      </Lurt.SortableItem>
    </Lurt.SortableList>
  ),
  Table: (p) => <Lurt.Table ref={p.ref} style={p.style} aria-label="Members" />,
  TableHeader: (p) => table(<Lurt.TableHeader ref={p.ref} style={p.style} />),
  TableBody: (p) => table(<Lurt.TableBody ref={p.ref} style={p.style} />),
  TableRow: (p) => rows(<Lurt.TableRow ref={p.ref} style={p.style} />),
  TableStackedRow: (p) => rows(<Lurt.TableStackedRow ref={p.ref} style={p.style} name="Ada" />),
  TableHead: (p) =>
    table(
      <Lurt.TableHeader>
        <Lurt.TableRow>
          <Lurt.TableHead ref={p.ref} style={p.style}>
            Name
          </Lurt.TableHead>
        </Lurt.TableRow>
      </Lurt.TableHeader>,
    ),
  TableCell: (p) =>
    cell(
      <Lurt.TableCell ref={p.ref} style={p.style}>
        Ada
      </Lurt.TableCell>,
    ),
  TablePerson: (p) => cell(<Lurt.TablePerson ref={p.ref} style={p.style} name="Ada" />),
  TableContainer: (p) => <Lurt.TableContainer ref={p.ref} style={p.style} />,
  TableToolbar: (p) => <Lurt.TableToolbar ref={p.ref} style={p.style} title="Members" />,
  TableFooter: (p) => <Lurt.TableFooter ref={p.ref} style={p.style} />,
  TableSelectionBar: (p) => <Lurt.TableSelectionBar ref={p.ref} style={p.style} count={1} />,
  TableEmpty: (p) => <Lurt.TableEmpty ref={p.ref} style={p.style} title="Nothing" />,
  VirtualList: (p) => (
    <Lurt.VirtualList
      ref={p.ref}
      style={p.style}
      items={['one']}
      getKey={(item) => item}
      renderItem={(item) => <NativeText>{item}</NativeText>}
    />
  ),
  Container: (p) => <Lurt.Container ref={p.ref} style={p.style} />,
  Grid: (p) => <Lurt.Grid ref={p.ref} style={p.style} />,
  Stack: (p) => <Lurt.Stack ref={p.ref} style={p.style} />,
  StackItem: (p) => <Lurt.StackItem ref={p.ref} style={p.style} />,
  SafeArea: (p) => <Lurt.SafeArea ref={p.ref} style={p.style} />,
  KeyboardAvoidingContainer: (p) => <Lurt.KeyboardAvoidingContainer ref={p.ref} style={p.style} />,
  SplitView: (p) => (
    <Lurt.SplitView ref={p.ref} style={p.style}>
      <Lurt.SplitViewDetail />
    </Lurt.SplitView>
  ),
  SplitViewPrimary: (p) => (
    <Lurt.SplitView>
      <Lurt.SplitViewPrimary ref={p.ref} style={p.style} />
    </Lurt.SplitView>
  ),
  SplitViewDetail: (p) => (
    <Lurt.SplitView>
      <Lurt.SplitViewDetail ref={p.ref} style={p.style} />
    </Lurt.SplitView>
  ),
  AppBar: (p) => <Lurt.AppBar ref={p.ref} style={p.style} title="Home" />,
  AppBarLargeTitle: (p) => (
    <Lurt.AppBarLargeTitle ref={p.ref} style={p.style}>
      Home
    </Lurt.AppBarLargeTitle>
  ),
  BottomNavigation: (p) => (
    <Lurt.BottomNavigation ref={p.ref} style={p.style}>
      {null}
    </Lurt.BottomNavigation>
  ),
  BottomNavigationItem: (p) => (
    <Lurt.BottomNavigation>
      <Lurt.BottomNavigationItem ref={p.ref} style={p.style} icon={<NativeText>i</NativeText>}>
        Home
      </Lurt.BottomNavigationItem>
    </Lurt.BottomNavigation>
  ),
  BottomNavigationAction: (p) => (
    <Lurt.BottomNavigation>
      <Lurt.BottomNavigationAction ref={p.ref} style={p.style} aria-label="Add">
        <NativeText>+</NativeText>
      </Lurt.BottomNavigationAction>
    </Lurt.BottomNavigation>
  ),
  Breadcrumbs: (p) => (
    <Lurt.Breadcrumbs ref={p.ref} style={p.style}>
      {null}
    </Lurt.Breadcrumbs>
  ),
  Breadcrumb: (p) => (
    <Lurt.Breadcrumbs>
      <Lurt.Breadcrumb ref={p.ref} style={p.style}>
        Home
      </Lurt.Breadcrumb>
    </Lurt.Breadcrumbs>
  ),
  Pagination: (p) => <Lurt.Pagination ref={p.ref} style={p.style} count={3} />,
  PaginationItem: (p) => (
    <Lurt.PaginationItem ref={p.ref} style={p.style}>
      1
    </Lurt.PaginationItem>
  ),
  SegmentedControl: (p) => (
    <Lurt.SegmentedControl ref={p.ref} style={p.style} aria-label="View" children={null} />
  ),
  Segment: (p) => (
    <Lurt.SegmentedControl aria-label="View">
      <Lurt.Segment ref={p.ref} style={p.style} value="one">
        One
      </Lurt.Segment>
    </Lurt.SegmentedControl>
  ),
  Tabs: (p) => (
    <Lurt.Tabs ref={p.ref} style={p.style}>
      {null}
    </Lurt.Tabs>
  ),
  TabsList: (p) => (
    <Lurt.Tabs>
      <Lurt.TabsList ref={p.ref} style={p.style} aria-label="Views">
        {null}
      </Lurt.TabsList>
    </Lurt.Tabs>
  ),
  Tab: (p) => (
    <Lurt.Tabs>
      <Lurt.TabsList aria-label="Views">
        <Lurt.Tab ref={p.ref} style={p.style} value="one">
          One
        </Lurt.Tab>
      </Lurt.TabsList>
    </Lurt.Tabs>
  ),
  TabsPanel: (p) => (
    <Lurt.Tabs defaultValue="one">
      <Lurt.TabsPanel ref={p.ref} style={p.style} value="one">
        <NativeText>Body</NativeText>
      </Lurt.TabsPanel>
    </Lurt.Tabs>
  ),
  FloatingActionButton: (p) => (
    <Lurt.FloatingActionButton
      ref={p.ref}
      style={p.style}
      aria-label="Add"
      icon={<NativeText>+</NativeText>}
    />
  ),
  SidebarLayout: (p) => (
    <Lurt.SidebarLayout ref={p.ref} style={p.style}>
      {null}
    </Lurt.SidebarLayout>
  ),
  SidebarContent: (p) => (
    <Lurt.SidebarLayout>
      <Lurt.SidebarContent ref={p.ref} style={p.style} />
    </Lurt.SidebarLayout>
  ),
  Sidebar: (p) => <Lurt.Sidebar ref={p.ref} style={p.style} aria-label="Main" />,
  SidebarHeader: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarHeader
        ref={p.ref}
        style={p.style}
        mark={<NativeText>A</NativeText>}
        title="Acme"
      />
    </Lurt.Sidebar>
  ),
  SidebarNav: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarNav ref={p.ref} style={p.style} />
    </Lurt.Sidebar>
  ),
  SidebarGroup: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarNav>
        <Lurt.SidebarGroup ref={p.ref} style={p.style} label="Team" />
      </Lurt.SidebarNav>
    </Lurt.Sidebar>
  ),
  SidebarItem: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarNav>
        <Lurt.SidebarItem ref={p.ref} style={p.style}>
          Inbox
        </Lurt.SidebarItem>
      </Lurt.SidebarNav>
    </Lurt.Sidebar>
  ),
  SidebarSearch: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarSearch ref={p.ref} style={p.style} />
    </Lurt.Sidebar>
  ),
  SidebarTrigger: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarTrigger ref={p.ref} style={p.style} />
    </Lurt.Sidebar>
  ),
  SidebarAccount: (p) => (
    <Lurt.Sidebar aria-label="Main">
      <Lurt.SidebarAccount
        ref={p.ref}
        style={p.style}
        avatar={<NativeText>A</NativeText>}
        name="Ada"
      />
    </Lurt.Sidebar>
  ),
  SidebarAction: (p) => (
    <Lurt.SidebarAction ref={p.ref} style={p.style} aria-label="More">
      <NativeText>+</NativeText>
    </Lurt.SidebarAction>
  ),
  Markdown: (p) => (
    <Markdown ref={p.ref} style={p.style}>
      Hello
    </Markdown>
  ),
  MarkdownLink: (p) => (
    <MarkdownLink ref={p.ref} style={p.style}>
      Docs
    </MarkdownLink>
  ),
};

type Node = ReturnType<typeof screen.toJSON>;

/** Whether any view of the tree wears the mark. */
function marked(node: Node | string): boolean {
  if (!node || typeof node === 'string') return false;
  if (Array.isArray(node)) return node.some(marked);
  const style = StyleSheet.flatten(node.props.style) as { marginTop?: number } | undefined;
  return style?.marginTop === mark.marginTop || (node.children ?? []).some(marked);
}

test.each(Object.entries(cases))('%s takes a style and a ref', async (_name, draw) => {
  const ref = createRef<never>();
  await render(<GestureHandlerRootView>{draw({ ref, style: mark })}</GestureHandlerRootView>);
  // A carousel draws its slides once it knows how wide it is.
  const viewport = screen.queryByTestId('carousel-viewport');
  if (viewport) {
    await fireEvent(viewport, 'layout', { nativeEvent: { layout: { width: 320, height: 220 } } });
  }

  expect(ref.current).toBeTruthy();
  expect(marked(screen.toJSON())).toBe(true);
});
