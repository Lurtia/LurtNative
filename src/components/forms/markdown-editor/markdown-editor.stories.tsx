import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { PickedFile } from '../../../lib/files';
import { Markdown } from '../../typography/markdown/markdown';
import type { EditorTrigger, EditorUpload } from '../editor/types';
import { MarkdownEditor } from './markdown-editor';

const mentions = [
  { id: 'ada', label: 'Ada Lovelace', description: 'ada@acme.dev' },
  { id: 'grace', label: 'Grace Hopper', description: 'grace@acme.dev' },
  { id: 'lukasz', label: 'Łukasz Żak', description: 'lukasz@acme.dev' },
  { id: 'katherine', label: 'Katherine Johnson' },
];
const issues = [
  { id: '12', label: 'Login fails on Safari', hint: '#12', insert: '[#12](/issues/12)' },
  { id: '31', label: 'Export to CSV', hint: '#31', insert: '[#31](/issues/31)' },
];
const triggers: EditorTrigger[] = [
  { character: '#', label: 'Issues', items: issues, allowSpaces: true },
];

/** A picker that answers at once, and an upload that takes a moment. */
let picked = 0;
export const pickFake = (): PickedFile[] => {
  picked += 1;
  return [{ name: `notes-${picked}.pdf`, uri: `file:///notes-${picked}.pdf` }];
};
export const uploadFake: EditorUpload = (file, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 10;
      onProgress(percent);
      if (percent < 100) return;
      clearInterval(timer);
      resolve({ url: `https://example.com/${file.name}` });
    }, 200);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('aborted'));
    });
  });

const sample = `## Plan

Ask [@Ada Lovelace](mention:ada) about **the release**.

- [ ] Write the notes
- [ ] Tag it
`;

const meta = {
  title: 'Forms/MarkdownEditor',
  component: MarkdownEditor,
  args: {
    label: 'Description',
    placeholder: 'Write, or type / for commands',
    helper: 'Markdown is kept as typed.',
    toolbar: true,
    disabled: false,
    readOnly: false,
    mentions,
    triggers,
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
} satisfies Meta<typeof MarkdownEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const WithPreview: Story = {
  args: {
    defaultValue: sample,
    renderPreview: (value) => <Markdown>{value}</Markdown>,
  },
};

export const AllStates: Story = {
  render: () => (
    <View className="gap-5">
      <MarkdownEditor label="Empty" minRows={2} />
      <MarkdownEditor label="Filled" defaultValue={sample} />
      <MarkdownEditor label="Invalid" error="Write at least a line." minRows={2} />
      <MarkdownEditor label="Read only" defaultValue="**Kept** as it is." readOnly minRows={2} />
      <MarkdownEditor label="Disabled" disabled minRows={2} />
    </View>
  ),
};

/** A search elsewhere: the list says so while it waits. */
function Searching() {
  const [found, setFound] = useState<typeof mentions>([]);
  const [loading, setLoading] = useState(false);
  return (
    <MarkdownEditor
      label="Mention someone"
      mentions={found}
      filterMentions={false}
      mentionsLoading={loading}
      onMentionQueryChange={(query) => {
        setFound([]);
        setLoading(query !== null);
        if (query === null) return;
        setTimeout(() => {
          setLoading(false);
          setFound(mentions.filter((one) => one.label.toLowerCase().includes(query.toLowerCase())));
        }, 800);
      }}
    />
  );
}

export const RemoteMentions: Story = { render: () => <Searching /> };
