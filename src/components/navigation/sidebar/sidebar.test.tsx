import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Folder, House } from 'lucide-react-native';
import { Text, useWindowDimensions } from 'react-native';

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
import { SidebarContent, SidebarLayout, type SidebarLayoutProps } from './sidebar-layout';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: unknown }) => children,
  usePanGesture: () => ({}),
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
      <SidebarAccount avatar={<Text>AK</Text>} name="Anna" email="anna@lurt.dev" />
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
