import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Folder, House } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Keyboard, Linking, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { Menu, MenuContent, MenuItem, MenuTrigger } from '../../overlays/menu';
import {
  Sidebar,
  SidebarAccount,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarNav,
  SidebarSearch,
  SidebarTrigger,
  type SidebarProps,
} from './sidebar';
import { SidebarAction } from './sidebar-action';
import { SidebarContent, SidebarLayout, type SidebarLayoutProps } from './sidebar-layout';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: ({ children }: { children: unknown }) => children,
  GestureDetector: ({ children }: { children: unknown }) => children,
  // Every setting of a gesture hands the gesture back.
  Gesture: {
    Pan: () => {
      const gesture: object = new Proxy({}, { get: () => () => gesture });
      return gesture;
    },
  },
}));

const windowOf = (width: number) =>
  jest.mocked(useWindowDimensions).mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });

// The groups wait a frame before they move; no test should run into one.
jest.useFakeTimers();
beforeEach(() => windowOf(1024));

function Example(props: SidebarProps) {
  return (
    <Sidebar {...props}>
      <SidebarHeader mark="L" title="Lurt" action={<SidebarTrigger />} />
      <SidebarSearch />
      <SidebarNav>
        <SidebarGroup label="Workspace">
          <SidebarItem icon={<House />}>Home</SidebarItem>
          <SidebarItem icon={<Folder />} value="projects">
            Projects
          </SidebarItem>
          <SidebarItem items={<SidebarItem value="issues">Issues</SidebarItem>}>Team</SidebarItem>
          <SidebarItem disabled>Billing</SidebarItem>
        </SidebarGroup>
      </SidebarNav>
      <SidebarAccount avatar={<Text>AK</Text>} name="Anna" description="anna@lurt.dev" />
    </Sidebar>
  );
}

const item = (name: string) => screen.getByRole('button', { name });
const trigger = () => item('Toggle sidebar');

test('selects an item', async () => {
  const onValueChange = jest.fn();
  await render(<Example defaultValue="Home" onValueChange={onValueChange} />);
  expect(item('Home')).toBeSelected();

  await fireEvent.press(item('Projects'));

  expect(onValueChange).toHaveBeenCalledWith('projects');
  expect(item('Projects')).toBeSelected();
  expect(item('Home')).not.toBeSelected();
});

test('follows its caller and leaves a disabled item alone', async () => {
  const onValueChange = jest.fn();
  await render(<Example value="Home" onValueChange={onValueChange} />);
  await fireEvent.press(item('Billing'));
  expect(item('Billing')).toBeDisabled();
  await fireEvent.press(item('Projects'));
  expect(onValueChange).toHaveBeenCalledTimes(1);
  expect(item('Home')).toBeSelected();
});

test('opens its nested items, and stands for the current page while they are closed', async () => {
  await render(<Example />);
  expect(item('Team')).toBeCollapsed();

  await fireEvent.press(item('Team'));
  expect(item('Team')).toBeExpanded();
  await fireEvent.press(item('Issues'));
  expect(item('Issues')).toBeSelected();
  expect(item('Team')).not.toBeSelected();

  await fireEvent.press(item('Team'));
  expect(item('Team')).toBeSelected();
});

test('collapses to a rail and back', async () => {
  const onModeChange = jest.fn();
  const onCollapsedChange = jest.fn();
  await render(<Example onModeChange={onModeChange} onCollapsedChange={onCollapsedChange} />);
  expect(trigger()).toBeExpanded();

  await fireEvent.press(trigger());

  expect(onModeChange).toHaveBeenCalledWith('rail');
  expect(onCollapsedChange).toHaveBeenCalledWith(true);
  expect(trigger()).toBeCollapsed();
});

test('opens the rail for nested items', async () => {
  await render(<Example defaultMode="rail" />);
  await fireEvent.press(item('Team'));
  expect(trigger()).toBeExpanded();
  expect(item('Team')).toBeExpanded();
});

function Screen(props: Omit<SidebarLayoutProps, 'children'>) {
  return (
    <SidebarLayout {...props}>
      <Example />
      <SidebarContent>
        <SidebarTrigger />
        <Text>Board</Text>
      </SidebarContent>
    </SidebarLayout>
  );
}

test('is a drawer on a phone, which the page opens and a choice closes', async () => {
  windowOf(390);
  const onOpenChange = jest.fn();
  await render(<Screen onOpenChange={onOpenChange} />);
  expect(screen.queryByRole('button', { name: 'Projects' })).toBeNull();

  await fireEvent.press(item('Open sidebar'));
  expect(onOpenChange).toHaveBeenLastCalledWith(true);
  await fireEvent.press(item('Projects'));

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(screen.queryByRole('button', { name: 'Projects' })).toBeNull();
});

test('closes the drawer from its backdrop', async () => {
  windowOf(390);
  const onOpenChange = jest.fn();
  await render(<Screen defaultOpen onOpenChange={onOpenChange} />);
  await act(() => fireEvent.press(item('Close sidebar')));
  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('stays beside the page on a tablet, where the page can work it too', async () => {
  await render(<Screen />);
  expect(screen.queryByRole('button', { name: 'Open sidebar' })).toBeNull();
  const [, inPage] = screen.getAllByRole('button', { name: 'Toggle sidebar' });

  await fireEvent.press(inPage!);

  for (const each of screen.getAllByRole('button', { name: 'Toggle sidebar' })) {
    expect(each).toBeCollapsed();
  }
});

/** Tells every box where it is, as the screen would, so that the pill knows its way. */
async function layOut() {
  const boxes = screen.root!.queryAll((node) => typeof node.props.onLayout === 'function');
  for (const [index, box] of boxes.entries()) {
    await fireEvent(box, 'layout', {
      nativeEvent: { layout: { x: 0, y: index * 48, width: 240, height: 44 } },
    });
  }
}

const pill = () => screen.getByTestId('sidebar-pill', { includeHiddenElements: true });

test('slides the highlight to the next item beside a page', async () => {
  await render(<Screen />);
  await layOut();
  await fireEvent.press(item('Home'));
  await fireEvent.press(item('Projects'));
  expect(pill()).toHaveStyle({ opacity: 1 });
  await act(() => jest.runAllTimers());
  expect(pill()).toHaveStyle({ opacity: 0 });
});

test('leaves the highlight still in a drawer, which a choice closes', async () => {
  windowOf(390);
  await render(<Screen />);
  await fireEvent.press(item('Open sidebar'));
  await layOut();
  await fireEvent.press(item('Home'));
  await fireEvent.press(item('Open sidebar'));
  await fireEvent.press(item('Projects'));
  expect(pill()).toHaveStyle({ opacity: 0 });
});

test('moves to another variant and density instead of jumping', async () => {
  const view = (props?: SidebarProps) => <Example {...props} />;
  const rendered = await render(view());
  const moved = (element: ReturnType<typeof item>): string[] =>
    StyleSheet.flatten(element.props.style).transitionProperty;

  // The names have to be those of the styles, or nothing moves.
  expect(moved(item('Home'))).toEqual(['paddingStart', 'paddingEnd']);
  expect(moved(screen.getByLabelText('Sidebar'))).toEqual(
    expect.arrayContaining(['width', 'backgroundColor', 'boxShadow']),
  );

  await rendered.rerender(view({ variant: 'docked', density: 'compact' }));

  expect(item('Home')).toHaveStyle({ paddingStart: 10, paddingEnd: 6 });
});

describe('links and actions', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  beforeEach(() => openURL.mockClear());

  const nav = (children: ReactNode, props?: SidebarProps) => (
    <Sidebar {...props}>
      <SidebarNav>{children}</SidebarNav>
    </Sidebar>
  );
  const link = (name: string) => screen.getByRole('link', { name });

  test('opens the address of a link, which is also its value', async () => {
    const onValueChange = jest.fn();
    await render(nav(<SidebarItem href="lurt://home">Home</SidebarItem>, { onValueChange }));

    await fireEvent.press(link('Home'));

    expect(openURL).toHaveBeenCalledWith('lurt://home');
    expect(onValueChange).toHaveBeenCalledWith('lurt://home');
    expect(link('Home')).toBeSelected();
  });

  test('leaves the way to a router that prevents the default', async () => {
    await render(
      nav(
        <SidebarItem href="/home" onPress={(event) => event.preventDefault()}>
          Home
        </SidebarItem>,
      ),
    );
    const event = {
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    await fireEvent.press(link('Home'), event);
    expect(link('Home')).toBeSelected();
    expect(openURL).not.toHaveBeenCalled();
  });

  test('gives the nested items of a link a button of their own', async () => {
    const onOpenChange = jest.fn();
    const branch = (toggleLabel?: string) =>
      nav(
        <SidebarItem
          href="lurt://team"
          toggleLabel={toggleLabel}
          onOpenChange={onOpenChange}
          items={<SidebarItem>Issues</SidebarItem>}
        >
          Team
        </SidebarItem>,
      );
    const rendered = await render(branch());

    await fireEvent.press(link('Team'));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(item('Toggle Team')).toBeCollapsed();

    await fireEvent.press(item('Toggle Team'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(item('Toggle Team')).toBeExpanded();
    expect(item('Issues')).toBeOnTheScreen();

    await rendered.rerender(branch('Team pages'));
    expect(item('Team pages')).toBeOnTheScreen();
  });

  test('has actions beside an item and a group, which the rail hides', async () => {
    const onAdd = jest.fn();
    const onValueChange = jest.fn();
    const view = (collapsed: boolean) =>
      nav(
        <SidebarGroup
          label="Workspace"
          action={<SidebarAction aria-label="Add a page" onPress={onAdd} />}
        >
          <SidebarItem
            action={
              <Menu>
                <MenuTrigger render={<SidebarAction aria-label="Options of Home" />} />
                <MenuContent>
                  <MenuItem>Rename</MenuItem>
                </MenuContent>
              </Menu>
            }
          >
            Home
          </SidebarItem>
        </SidebarGroup>,
        { collapsed, onValueChange },
      );
    const rendered = await render(view(false));

    await fireEvent.press(item('Add a page'));
    expect(onAdd).toHaveBeenCalledTimes(1);
    await fireEvent.press(item('Options of Home'));
    expect(screen.getByText('Rename')).toBeOnTheScreen();
    expect(onValueChange).not.toHaveBeenCalled();

    await rendered.rerender(view(true));
    expect(screen.queryByRole('button', { name: 'Add a page' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Options of Home' })).toBeNull();
  });
});

test('puts the keyboard away as the drawer opens', async () => {
  windowOf(390);
  const dismiss = jest.spyOn(Keyboard, 'dismiss');
  await render(<Screen />);
  expect(dismiss).not.toHaveBeenCalled();
  await fireEvent.press(item('Open sidebar'));
  expect(dismiss).toHaveBeenCalledTimes(1);
});

test('does not bring the drawer back over a window that was wide in between', async () => {
  const onOpenChange = jest.fn();
  windowOf(390);
  const view = await render(<Screen defaultOpen onOpenChange={onOpenChange} />);
  windowOf(900);
  await view.rerender(<Screen defaultOpen onOpenChange={onOpenChange} />);
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
});
