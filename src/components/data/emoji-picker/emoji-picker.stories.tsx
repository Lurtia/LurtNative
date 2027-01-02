import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Sheet, SheetContent, SheetTrigger } from '../../overlays/sheet';
import { Text } from '../../typography/text';
import { EmojiPicker, type EmojiPickerProps } from './emoji-picker';

function Picking(props: EmojiPickerProps) {
  const [picked, setPicked] = useState('');
  return (
    <View className="items-start gap-3">
      <EmojiPicker {...props} onSelect={setPicked} />
      <Text size="sm" tone="muted">
        Picked: {picked}
      </Text>
    </View>
  );
}

const meta = {
  title: 'Data/EmojiPicker',
  component: EmojiPicker,
  render: (args) => <Picking {...args} />,
} satisfies Meta<typeof EmojiPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Opened by a button, as a sheet from the bottom edge. */
function InSheetExample() {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState('');
  return (
    <View className="items-start gap-3">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger render={<Button variant="secondary">Pick an emoji</Button>} />
        <SheetContent title="Pick an emoji">
          <EmojiPicker
            className="w-full"
            onSelect={(emoji) => {
              setPicked(emoji);
              setOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>
      <Text size="sm" tone="muted">
        Picked: {picked}
      </Text>
    </View>
  );
}

export const InSheet: Story = { render: () => <InSheetExample /> };

/** A set of its own, and other words. */
export const Custom: Story = {
  args: {
    emojis: [
      { emoji: '👍', name: 'tak' },
      { emoji: '👎', name: 'nie' },
      { emoji: '🎉', name: 'brawo' },
    ],
    labels: {
      search: 'Szukaj emoji',
      placeholder: 'Szukaj',
      clear: 'Wyczyść',
      grid: 'Emoji',
      emptyMessage: 'Nie ma takiego emoji',
      found: (count) => `Znaleziono: ${count}`,
    },
  },
};
