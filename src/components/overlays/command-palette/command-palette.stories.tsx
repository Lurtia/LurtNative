import type { Meta, StoryObj } from '@storybook/react-native';
import { FilePlus, Moon, Settings } from 'lucide-react-native';

import { Button } from '../../forms/button';
import { CommandPalette } from './command-palette';

const commands = [
  { value: 'new', label: 'New document', icon: <FilePlus />, shortcut: '⌘N' },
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

const meta = {
  title: 'Overlays/CommandPalette',
  component: CommandPalette,
  args: { commands, steps, loading: false },
  render: (args) => (
    <CommandPalette {...args} trigger={<Button size="md">Search commands</Button>} />
  ),
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Loading: Story = { args: { commands: [], loading: true } };
