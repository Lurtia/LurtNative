import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { pickFake, uploadFake } from '../../../test/story-uploads';
import { Text } from '../../typography/text';
import { RichTextEditor } from './rich-text-editor';

const mentions = [
  { id: 'ada', label: 'Ada Lovelace', description: 'ada@acme.dev' },
  { id: 'grace', label: 'Grace Hopper', description: 'grace@acme.dev' },
  { id: 'lukasz', label: 'Łukasz Żak', description: 'lukasz@acme.dev' },
];

const sample = `## Plan

Ask [@Ada Lovelace](mention:ada) about **the release**, then read [the notes](https://example.com).

- [x] Write the notes
- [ ] Tag it

> Ship small.`;

const meta = {
  title: 'Forms/RichTextEditor',
  component: RichTextEditor,
  args: {
    label: 'Description',
    placeholder: 'Write something',
    helper: 'Kept as Markdown.',
    toolbar: true,
    disabled: false,
    readOnly: false,
    mentions,
    onUpload: uploadFake,
    onPickFiles: pickFake,
  },
  decorators: [
    (Story) => (
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="pb-60">
        <Story />
      </ScrollView>
    ),
  ],
} satisfies Meta<typeof RichTextEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Formatted: Story = { args: { defaultValue: sample } };

export const AllStates: Story = {
  render: () => (
    <View className="gap-5">
      <RichTextEditor label="Empty" placeholder="Write something" minRows={2} />
      <RichTextEditor label="Invalid" error="Write at least a line." minRows={2} />
      <RichTextEditor label="Read only" defaultValue="**Kept** as it is." readOnly minRows={2} />
      <RichTextEditor label="Disabled" disabled minRows={2} />
    </View>
  ),
};

/** The Markdown the editor reports, under it. */
function Watched() {
  const [value, setValue] = useState(sample);
  return (
    <View className="gap-3">
      <RichTextEditor label="Notes" value={value} onValueChange={setValue} />
      <Text size="xs" tone="muted">
        {value}
      </Text>
    </View>
  );
}

export const Markdown: Story = { render: () => <Watched /> };
