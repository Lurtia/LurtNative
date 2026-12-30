import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
  type AlertDialogLayout,
  type AlertDialogTone,
} from './alert-dialog';

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 1500));

function Example({ tone, layout }: { tone: AlertDialogTone; layout: AlertDialogLayout }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={<Button size="md" variant="secondary" />}>
        Delete the file
      </AlertDialogTrigger>
      <AlertDialogContent
        tone={tone}
        layout={layout}
        title="Delete the file?"
        description="It will be gone for everyone."
        confirmLabel="Delete"
        onConfirm={wait}
      />
    </AlertDialog>
  );
}

const meta = {
  title: 'Overlays/AlertDialog',
  component: Example,
  args: { tone: 'danger' as AlertDialogTone, layout: 'default' as AlertDialogLayout },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'warning', 'danger'] },
    layout: { control: 'inline-radio', options: ['default', 'centered'] },
  },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Tones: Story = {
  render: () => (
    <View className="gap-3">
      {(['neutral', 'warning', 'danger'] as const).map((tone) => (
        <Example key={tone} tone={tone} layout="centered" />
      ))}
    </View>
  ),
};
