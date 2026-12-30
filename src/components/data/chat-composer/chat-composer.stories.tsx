import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { PickedFile } from '../../../lib/files';
import { AnimatedView } from '../../../lib/animated';
import { fade, layout } from '../../../lib/motion';
import { Text } from '../../typography/text';
import { ChatComposer, type ChatComposerProps } from './chat-composer';

const report = { id: 'report', name: 'report.pdf' };
const many = [
  'report.pdf',
  'notes.txt',
  'budget-2027.xlsx',
  'screenshot.png',
  'contract-final-v3.docx',
  'logo.svg',
  'meeting.ics',
  'brand-guidelines.pdf',
  'photo.jpg',
  'archive.zip',
].map((name) => ({ id: name, name }));

/** A picker that answers with a file of its own each time, in place of a real one. */
let next = 0;
const pickFake = (): PickedFile[] => {
  next += 1;
  return [{ name: `attachment-${next}.pdf`, uri: `file:///attachment-${next}.pdf` }];
};

const message = fade('quick', 'fast');

/** The composer under the messages it sends. */
function Conversation({ slow = false, ...props }: ChatComposerProps & { slow?: boolean }) {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <View className="w-full gap-2">
      {sent.map((text, index) => (
        <AnimatedView
          key={index}
          entering={message.entering}
          layout={layout()}
          className="self-end rounded-lg bg-accent-soft px-3 py-2"
        >
          <Text size="md">{text}</Text>
        </AnimatedView>
      ))}
      <ChatComposer
        onPickFiles={pickFake}
        {...props}
        onSend={({ text, attachments }) => {
          const line = [text.trim(), ...attachments.map(({ name }) => name)]
            .filter(Boolean)
            .join('\n');
          if (!slow) return setSent((all) => [...all, line]);
          return new Promise<void>((done) =>
            setTimeout(() => {
              setSent((all) => [...all, line]);
              done();
            }, 1500),
          );
        }}
      />
    </View>
  );
}

const meta = {
  title: 'Data/ChatComposer',
  component: ChatComposer,
  args: {
    placeholder: 'Message',
    sendOnEnter: false,
    maxRows: 6,
    attachable: true,
    multiple: true,
    loading: false,
    disabled: false,
    readOnly: false,
  },
  render: (args) => <Conversation {...args} />,
} satisfies Meta<typeof ChatComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** Sending takes a while: the message stays, with the loading line. */
export const Sending: Story = { render: (args) => <Conversation {...args} slow /> };

export const AllStates: Story = {
  render: () => (
    <ScrollView contentContainerClassName="gap-5">
      {(
        [
          ['Empty', {}],
          ['Typing', { defaultValue: 'I’ll look at it now' }],
          ['Attaching', { defaultValue: 'Here is the report', defaultAttachments: [report] }],
          ['Many files', { defaultAttachments: many }],
          ['Multi-line', { defaultValue: 'First line\nSecond line\nThird line' }],
          ['Loading', { defaultValue: 'I’ll look at it now', loading: true }],
          ['Disabled', { disabled: true }],
          ['Disabled, filled', { disabled: true, defaultValue: 'Here is the report' }],
          ['Read only', { readOnly: true, defaultValue: 'Here is the report' }],
        ] as const
      ).map(([state, props]) => (
        <View key={state} className="gap-2">
          <Text size="xs" weight="semibold" tone="muted">
            {state}
          </Text>
          <ChatComposer
            {...props}
            aria-label={`Message, ${state}`}
            loadingLabel=""
            onPickFiles={pickFake}
          />
        </View>
      ))}
    </ScrollView>
  ),
};
