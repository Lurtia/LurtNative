import type { Meta, StoryObj } from '@storybook/react-native';
import { Copy, Folder, Pencil, Trash2 } from 'lucide-react-native';

import { Button } from '../../forms/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuHeader,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from './menu';

const meta = {
  title: 'Overlays/Menu',
  component: Menu,
  args: { children: null },
  render: () => (
    <Menu>
      <MenuTrigger render={<Button size="md" variant="secondary" />}>Actions</MenuTrigger>
      <MenuContent aria-label="Actions">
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
        <MenuSeparator />
        <MenuItem icon={<Trash2 />} variant="danger">
          Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  ),
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Choices: Story = {
  render: () => (
    <Menu>
      <MenuTrigger render={<Button size="md" variant="secondary" />}>View</MenuTrigger>
      <MenuContent aria-label="View">
        <MenuHeader title="Sam Carter" description="sam@example.com" />
        <MenuCheckboxItem defaultChecked>Show previews</MenuCheckboxItem>
        <MenuSeparator />
        <MenuGroup label="Sort by" footnote="Applies to this folder.">
          <MenuRadioGroup aria-label="Sort by" defaultValue="name">
            <MenuRadioItem value="name">Name</MenuRadioItem>
            <MenuRadioItem value="date">Date</MenuRadioItem>
          </MenuRadioGroup>
        </MenuGroup>
      </MenuContent>
    </Menu>
  ),
};
