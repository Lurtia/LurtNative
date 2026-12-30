import type { Meta, StoryObj } from '@storybook/react-native';

import { Button } from '../../forms/button';
import {
  ActionSheet,
  ActionSheetContent,
  ActionSheetItem,
  ActionSheetTrigger,
} from './action-sheet';

const meta = {
  title: 'Overlays/ActionSheet',
  component: ActionSheet,
  args: { children: null },
  render: () => (
    <ActionSheet>
      <ActionSheetTrigger render={<Button size="md" />}>Change the photo</ActionSheetTrigger>
      <ActionSheetContent title="Profile photo" description="Shown to your team.">
        <ActionSheetItem>Take a photo</ActionSheetItem>
        <ActionSheetItem>Choose from the library</ActionSheetItem>
        <ActionSheetItem variant="danger">Remove</ActionSheetItem>
      </ActionSheetContent>
    </ActionSheet>
  ),
} satisfies Meta<typeof ActionSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
