import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Checkbox } from '../../forms/checkbox';
import { Select } from '../../forms/select';
import { TextField } from '../../forms/text-field';
import { Sheet, SheetClose, SheetContent, SheetTrigger, type SheetVariant } from './sheet';

const meta = {
  title: 'Overlays/Sheet',
  component: Sheet,
  args: { variant: 'edge' as SheetVariant, children: null },
  argTypes: { variant: { control: 'inline-radio', options: ['edge', 'floating'] } },
  render: ({ variant }) => (
    <Sheet variant={variant}>
      <SheetTrigger render={<Button size="md" />}>Open the sheet</SheetTrigger>
      <SheetContent
        title="Share the report"
        description="Everyone with the link can read it."
        actions={
          <>
            <SheetClose render={<Button size="md" variant="secondary" />}>Cancel</SheetClose>
            <SheetClose render={<Button size="md" />}>Share</SheetClose>
          </>
        }
      />
    </Sheet>
  ),
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Form: Story = {
  render: () => (
    <Sheet>
      <SheetTrigger render={<Button size="md" />}>New task</SheetTrigger>
      <SheetContent
        title="New task"
        actions={<SheetClose render={<Button size="md" />}>Create</SheetClose>}
      >
        <View className="gap-3">
          <TextField size="md" label="Name" placeholder="What has to be done" />
          <Select
            size="md"
            label="Priority"
            options={[
              { value: 'low', label: 'Low' },
              { value: 'high', label: 'High' },
            ]}
          />
          <Checkbox label="Tell me when it is done" />
        </View>
      </SheetContent>
    </Sheet>
  ),
};
