import {
  ActionSheet,
  ActionSheetContent,
  ActionSheetItem,
  ActionSheetTrigger,
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  Button,
  Card,
  Checkbox,
  CommandPalette,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  Heading,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
  Modal,
  ModalClose,
  ModalContent,
  ModalTrigger,
  Picker,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Text,
  TextField,
  type DrawerSide,
  type ModalVariant,
} from '@lurtia/lurt-native';
import { Copy, FilePlus, Folder, Moon, Pencil, Settings, Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { useDemo } from './demo-state';

const labels = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature' },
  { value: 'docs', label: 'Documentation' },
  { value: 'design', label: 'Design', unavailable: 'Ask the design team' },
];

// Keyboard shortcuts are of use where there is a keyboard, so not on a phone.
const commandsFor = (keys: boolean) => [
  { value: 'new', label: 'New document', icon: <FilePlus />, ...(keys && { shortcut: '⌘N' }) },
  { value: 'copy', label: 'Duplicate', icon: <Copy /> },
  {
    label: 'Settings',
    commands: [
      { value: 'theme', label: 'Change theme', icon: <Moon />, step: 'themes' },
      {
        value: 'account',
        label: 'Account',
        icon: <Settings />,
        description: 'Name, email and password',
      },
      { value: 'sync', label: 'Sync now', unavailable: 'Needs a connection' },
    ],
  },
];
const commands = commandsFor(false);
const commandsWithKeys = commandsFor(true);

const steps = [
  {
    value: 'themes',
    label: 'Theme',
    commands: [
      { value: 'light', label: 'Light' },
      { value: 'dark', label: 'Dark' },
      { value: 'system', label: 'System' },
    ],
  },
];

function Dialog({
  requested,
  variant,
  label,
}: {
  requested?: string;
  variant: ModalVariant;
  label: string;
}) {
  const [open, setOpen] = useDemo(requested, variant === 'info' ? 'modal' : `modal-${variant}`);
  return (
    <Modal variant={variant} open={open} onOpenChange={setOpen}>
      <ModalTrigger render={<Button size="md" variant="secondary" />}>{label}</ModalTrigger>
      <ModalContent
        title={variant === 'danger' ? 'Delete the report?' : 'New folder'}
        description="Everyone on the team can see it."
        actions={
          <>
            <ModalClose render={<Button size="md" variant="secondary" />}>Cancel</ModalClose>
            <ModalClose
              render={<Button size="md" variant={variant === 'danger' ? 'danger' : 'primary'} />}
            >
              {variant === 'danger' ? 'Delete' : 'Create'}
            </ModalClose>
          </>
        }
      >
        {variant === 'form' ? <TextField size="md" label="Name" placeholder="Reports" /> : null}
      </ModalContent>
    </Modal>
  );
}

function SidePanel({ requested, side }: { requested?: string; side: DrawerSide }) {
  const [open, setOpen] = useDemo(requested, `drawer-${side}`);
  return (
    <Drawer side={side} open={open} onOpenChange={setOpen}>
      <DrawerTrigger render={<Button size="md" variant="secondary" />}>{side}</DrawerTrigger>
      <DrawerContent
        title="Filters"
        description="Swipe it away to close it."
        actions={<DrawerClose render={<Button size="md" />}>Apply</DrawerClose>}
      >
        <View className="gap-3">
          <Checkbox size="md" label="Only mine" defaultChecked />
          <Checkbox size="md" label="Show archived" />
        </View>
      </DrawerContent>
    </Drawer>
  );
}

function Actions({ requested }: { requested?: string }) {
  const [menu, setMenu] = useDemo(requested, 'menu');
  const [confirm, setConfirm] = useDemo(requested, 'alert-dialog');
  return (
    <>
      <Menu open={menu} onOpenChange={setMenu}>
        <MenuTrigger render={<Button size="md" variant="secondary" />}>Menu</MenuTrigger>
        <MenuContent aria-label="File actions">
          <MenuItem icon={<Pencil />}>Rename</MenuItem>
          <MenuItem icon={<Copy />} unavailable="Needs a connection">
            Duplicate
          </MenuItem>
          <MenuSubmenu>
            <MenuSubmenuTrigger icon={<Folder />}>Move to</MenuSubmenuTrigger>
            <MenuContent>
              <MenuItem>Archive</MenuItem>
              <MenuItem>Drafts</MenuItem>
            </MenuContent>
          </MenuSubmenu>
          <MenuCheckboxItem defaultChecked>Show previews</MenuCheckboxItem>
          <MenuSeparator />
          <MenuGroup label="Sort by">
            <MenuRadioGroup aria-label="Sort by" defaultValue="name">
              <MenuRadioItem value="name">Name</MenuRadioItem>
              <MenuRadioItem value="date">Date</MenuRadioItem>
            </MenuRadioGroup>
          </MenuGroup>
          <MenuSeparator />
          <MenuItem icon={<Trash2 />} tone="danger" onPress={() => setConfirm(true)}>
            Delete
          </MenuItem>
        </MenuContent>
      </Menu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogTrigger render={<Button size="md" variant="secondary" />}>
          Alert dialog
        </AlertDialogTrigger>
        <AlertDialogContent
          tone="danger"
          title="Delete the file?"
          description="It will be gone for everyone."
          confirmLabel="Delete"
          onConfirm={() => new Promise<void>((done) => setTimeout(done, 1500))}
        />
      </AlertDialog>
    </>
  );
}

export function OverlaysShowcase({ open: requested }: { open?: string }) {
  const [popover, setPopover] = useDemo(requested, 'popover');
  const [picker, setPicker] = useDemo(requested, 'picker');
  const [actions, setActions] = useDemo(requested, 'action-sheet');
  const [palette, setPalette] = useDemo(requested, 'command');
  const [step, setStep] = useDemo(requested, 'command-step');
  const [path, setPath] = useState<string[]>([]);
  const wide = useWindowDimensions().width >= 700;
  // Goes into a step on its own, as a press on `Change theme` would.
  useEffect(() => {
    if (!step) return;
    const timer = setTimeout(() => setPath(['themes']), 1200);
    return () => {
      clearTimeout(timer);
      setPath([]);
    };
  }, [step]);

  return (
    <View className="gap-3">
      <Heading level="h5">Overlays</Heading>
      <Card className="gap-4">
        <Text size="sm" tone="muted">
          Modal and alert dialog
        </Text>
        <View className="flex-row flex-wrap items-center gap-2">
          <Dialog requested={requested} variant="info" label="Modal" />
          <Dialog requested={requested} variant="form" label="Form" />
          <Dialog requested={requested} variant="danger" label="Danger" />
        </View>
        <Text size="sm" tone="muted">
          Drawer
        </Text>
        <View className="flex-row flex-wrap items-center gap-2">
          {(['right', 'left', 'top', 'bottom'] as const).map((side) => (
            <SidePanel key={side} requested={requested} side={side} />
          ))}
        </View>
        <Text size="sm" tone="muted">
          Menu, popover, picker
        </Text>
        <View className="flex-row flex-wrap items-center gap-2">
          <Actions requested={requested} />
          <Popover open={popover} onOpenChange={setPopover}>
            <PopoverTrigger render={<Button size="md" variant="secondary" />}>
              Popover
            </PopoverTrigger>
            <PopoverContent title="Storage" description="41 GB of 64 GB used.">
              <PopoverClose render={<Button />}>Got it</PopoverClose>
            </PopoverContent>
          </Popover>
          <Picker
            label="Labels"
            options={labels}
            multiple
            sheetOnPhones
            open={picker}
            onOpenChange={setPicker}
            onCreate={() => {}}
            trigger={
              <Button size="md" variant="secondary">
                Picker
              </Button>
            }
          />
          <ActionSheet open={actions} onOpenChange={setActions}>
            <ActionSheetTrigger render={<Button size="md" variant="secondary" />}>
              Action sheet
            </ActionSheetTrigger>
            <ActionSheetContent title="Profile photo" description="Shown to your team.">
              <ActionSheetItem>Take a photo</ActionSheetItem>
              <ActionSheetItem>Choose from the library</ActionSheetItem>
              <ActionSheetItem tone="danger">Remove</ActionSheetItem>
            </ActionSheetContent>
          </ActionSheet>
          <CommandPalette
            commands={wide ? commandsWithKeys : commands}
            steps={steps}
            open={palette || step}
            onOpenChange={(next) => {
              setPalette(next);
              if (!next) setStep(false);
            }}
            path={path}
            onPathChange={setPath}
            trigger={
              <Button size="md" variant="secondary">
                Command palette
              </Button>
            }
          />
        </View>
      </Card>
    </View>
  );
}
