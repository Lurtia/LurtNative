import {
  Badge,
  Button,
  Card,
  Heading,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Sidebar,
  SidebarAccount,
  SidebarAction,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarItem,
  SidebarLayout,
  SidebarNav,
  SidebarSearch,
  SidebarTrigger,
  Text,
  type SidebarDensity,
  type SidebarMode,
  type SidebarVariant,
} from '@lurtia/lurt-native';
import {
  ArrowLeft,
  Calendar,
  Ellipsis,
  FileText,
  Folder,
  House,
  LogOut,
  Mail,
  Plus,
  Settings,
  Users,
} from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

export function SidebarScreen({ onBack }: { onBack: () => void }) {
  const [page, setPage] = useState('Home');
  const [mode, setMode] = useState<SidebarMode>('expanded');
  const [variant, setVariant] = useState<SidebarVariant>('floating');
  const [density, setDensity] = useState<SidebarDensity>('default');
  const [extra, setExtra] = useState(false);

  return (
    <SidebarLayout>
      <Sidebar
        value={page}
        onValueChange={setPage}
        mode={mode}
        onModeChange={setMode}
        variant={variant}
        density={density}
      >
        <SidebarHeader mark="L" title="Lurt" subtitle="Design system" action={<SidebarTrigger />} />
        <SidebarSearch />
        <SidebarNav>
          <SidebarGroup
            label="Workspace"
            action={
              <SidebarAction aria-label="Add drafts" onPress={() => setExtra(true)}>
                <Plus />
              </SidebarAction>
            }
          >
            <SidebarItem icon={<House />}>Home</SidebarItem>
            <SidebarItem
              icon={<Folder />}
              defaultOpen={false}
              items={[
                <SidebarItem key="web">Website</SidebarItem>,
                <SidebarItem key="app">Mobile app</SidebarItem>,
                <SidebarItem key="brand">Brand</SidebarItem>,
              ]}
            >
              Projects
            </SidebarItem>
            <SidebarItem
              icon={<Calendar />}
              action={
                <Menu>
                  <MenuTrigger render={<SidebarAction aria-label="Options of Calendar" />}>
                    <Ellipsis />
                  </MenuTrigger>
                  <MenuContent>
                    <MenuItem>Rename</MenuItem>
                    <MenuItem onPress={() => setPage('Home')}>Leave</MenuItem>
                  </MenuContent>
                </Menu>
              }
            >
              Calendar
            </SidebarItem>
            {extra ? (
              <SidebarItem key="drafts" icon={<FileText />}>
                Drafts
              </SidebarItem>
            ) : null}
            <SidebarItem icon={<Mail />} badge={<Badge>3</Badge>}>
              Inbox
            </SidebarItem>
          </SidebarGroup>
          <SidebarGroup label="Manage">
            <SidebarItem
              icon={<Users />}
              href="lurtnative://showcase?open=nav-sidebar"
              value="Team"
              items={<SidebarItem>Members</SidebarItem>}
            >
              Team
            </SidebarItem>
            <SidebarItem icon={<Settings />}>Settings</SidebarItem>
            <SidebarItem disabled icon={<FileText />}>
              Billing
            </SidebarItem>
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
          action={
            <IconButton variant="ghost" aria-label="Sign out">
              <LogOut />
            </IconButton>
          }
        />
      </Sidebar>
      <SidebarContent>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          <View className="flex-row items-center gap-3">
            <SidebarTrigger />
            <IconButton variant="secondary" aria-label="Back" onPress={onBack}>
              <ArrowLeft />
            </IconButton>
            <Heading level="h3">{page}</Heading>
          </View>
          <Card className="gap-3">
            <Text size="md" tone="muted">
              On a phone, swipe from the left edge. On a tablet the sidebar stays.
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <Button variant="secondary" onPress={() => setExtra(!extra)}>
                {extra ? 'Remove drafts' : 'Add drafts'}
              </Button>
              <Button
                variant="secondary"
                onPress={() => setVariant(variant === 'floating' ? 'docked' : 'floating')}
              >
                {variant === 'floating' ? 'Docked' : 'Floating'}
              </Button>
              <Button
                variant="secondary"
                onPress={() => setDensity(density === 'default' ? 'compact' : 'default')}
              >
                {density === 'default' ? 'Compact' : 'Default'}
              </Button>
              <Button
                variant="secondary"
                onPress={() => setMode(mode === 'hidden' ? 'expanded' : 'hidden')}
              >
                {mode === 'hidden' ? 'Show' : 'Hide'}
              </Button>
            </View>
          </Card>
        </ScrollView>
      </SidebarContent>
    </SidebarLayout>
  );
}
