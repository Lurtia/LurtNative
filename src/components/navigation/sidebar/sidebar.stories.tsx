import type { Meta, StoryObj } from '@storybook/react-native';
import { Calendar, Folder, House, Mail, Settings } from 'lucide-react-native';
import { View } from 'react-native';

import { Badge } from '../../data/badge';
import { Text } from '../../typography/text';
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
import { SidebarContent, SidebarLayout } from './sidebar-layout';

function App(props: SidebarProps) {
  return (
    <Sidebar {...props}>
      <SidebarHeader mark="L" title="Lurt" subtitle="Design system" action={<SidebarTrigger />} />
      <SidebarSearch />
      <SidebarNav>
        <SidebarGroup label="Workspace">
          <SidebarItem icon={<House />}>Home</SidebarItem>
          <SidebarItem
            icon={<Folder />}
            items={[
              <SidebarItem key="web">Website</SidebarItem>,
              <SidebarItem key="app">Mobile app</SidebarItem>,
            ]}
          >
            Projects
          </SidebarItem>
          <SidebarItem icon={<Calendar />}>Calendar</SidebarItem>
          <SidebarItem icon={<Mail />} badge={<Badge>3</Badge>}>
            Inbox
          </SidebarItem>
        </SidebarGroup>
        <SidebarGroup label="Manage">
          <SidebarItem icon={<Settings />}>Settings</SidebarItem>
          <SidebarItem disabled>Billing</SidebarItem>
        </SidebarGroup>
      </SidebarNav>
      <SidebarAccount
        avatar={
          <View className="size-10 items-center justify-center rounded-full bg-accent-soft">
            <Text size="sm">AK</Text>
          </View>
        }
        name="Anna Kowalska"
        email="anna@lurt.dev"
      />
    </Sidebar>
  );
}

const meta = {
  title: 'Navigation/Sidebar',
  component: Sidebar,
  args: { defaultValue: 'Home', variant: 'floating', density: 'default' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['floating', 'docked'] },
    density: { control: 'inline-radio', options: ['default', 'compact'] },
  },
  render: (args) => (
    <View className="h-[640px] flex-row">
      <App {...args} />
    </View>
  ),
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Rail: Story = { args: { defaultCollapsed: true } };

/** A drawer on a phone; a column beside the page on a tablet. */
export const Layout: Story = {
  render: (args) => (
    <View className="h-[640px]">
      <SidebarLayout safeArea={false}>
        <App {...args} />
        <SidebarContent>
          <View className="flex-row items-center gap-3 p-4">
            <SidebarTrigger />
            <Text size="md">Swipe from the edge, or press the button.</Text>
          </View>
        </SidebarContent>
      </SidebarLayout>
    </View>
  ),
};
