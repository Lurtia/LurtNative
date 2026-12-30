import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { FileUpload } from './file-upload';
import type { PickedFile } from '../../../lib/files';
import type { FilePicker } from './picker';

/** Gives a made-up file, so the story needs no permissions. */
const picker: FilePicker = {
  files: async () => [
    {
      uri: 'file:///notes.pdf',
      name: `Notes ${new Date().getSeconds()}.pdf`,
      size: 320 * 1024,
      mimeType: 'application/pdf',
    },
  ],
};

const report: PickedFile = {
  uri: 'file:///report.pdf',
  name: 'Annual report.pdf',
  size: 19 * 1024 * 1024,
  mimeType: 'application/pdf',
};
const photo: PickedFile = {
  uri: 'file:///team.jpg',
  name: 'Team.jpg',
  size: 2.4 * 1024 * 1024,
  mimeType: 'image/jpeg',
};
const clip: PickedFile = { uri: 'file:///demo.mp4', name: 'Demo.mp4', size: 48 * 1024 * 1024 };

const states = new Map([
  [report, { status: 'uploading' as const, progress: 64 }],
  [clip, { status: 'failed' as const }],
]);

const meta = {
  title: 'Forms/FileUpload',
  component: FileUpload,
  args: {
    multiple: true,
    disabled: false,
    description: 'PNG, JPG or PDF up to 10 MB',
    picker,
  },
} satisfies Meta<typeof FileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function Rows() {
  const [files, setFiles] = useState<readonly PickedFile[]>([report, photo, clip]);
  return (
    <FileUpload
      multiple
      picker={picker}
      value={files}
      onValueChange={setFiles}
      getFileState={(file) => states.get(file)}
      onFileRetry={() => {}}
    />
  );
}

export const Examples: Story = {
  render: () => (
    <View className="gap-4">
      <Rows />
      <FileUpload picker={picker} accept=".pdf" maxSize={1024 * 1024} title="Add a contract" />
      <FileUpload picker={picker} error="A file is required" />
      <FileUpload picker={picker} disabled />
    </View>
  ),
};
