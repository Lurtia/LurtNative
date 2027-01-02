import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import { Checkbox } from '../../forms/checkbox';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  type DrawerSide,
  type DrawerVariant,
} from './drawer';

const meta = {
  title: 'Overlays/Drawer',
  component: Drawer,
  args: { side: 'right' as DrawerSide, variant: 'edge' as DrawerVariant, children: null },
  argTypes: {
    side: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] },
    variant: { control: 'inline-radio', options: ['edge', 'floating'] },
  },
  render: ({ side, variant }) => (
    <Drawer side={side} variant={variant}>
      <DrawerTrigger render={<Button size="md" />}>Open the drawer</DrawerTrigger>
      <DrawerContent
        title="Filters"
        description="Swipe it away to close it."
        actions={<DrawerClose render={<Button size="md" />}>Apply</DrawerClose>}
      >
        <Checkbox label="Only mine" />
        <Checkbox label="Show archived" />
      </DrawerContent>
    </Drawer>
  ),
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Left: Story = { args: { side: 'left' } };
export const Floating: Story = { args: { variant: 'floating' } };
