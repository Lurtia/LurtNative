import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { useToastManager } from './toast';
import type { ToastType } from './toast-manager';

const types: ToastType[] = ['neutral', 'success', 'warning', 'danger', 'info'];

// The provider is the one of the app around the stories.
function Demo() {
  const toasts = useToastManager();
  return (
    <View className="flex-row flex-wrap gap-2">
      {types.map((type) => (
        <Button
          key={type}
          size="md"
          variant="secondary"
          onPress={() =>
            toasts.add({ type, title: `A ${type} toast`, description: 'Swipe it away' })
          }
        >
          {type}
        </Button>
      ))}
      <Button
        size="md"
        onPress={() =>
          toasts.add({
            title: 'Issue deleted',
            actionProps: { children: 'Undo', onPress: () => toasts.add({ title: 'Restored' }) },
          })
        }
      >
        With an action
      </Button>
      <Button
        size="md"
        onPress={() =>
          void toasts.promise(new Promise((done) => setTimeout(done, 2000)), {
            loading: { title: 'Uploading' },
            success: { title: 'Upload finished' },
            error: { title: 'Upload failed' },
          })
        }
      >
        Promise
      </Button>
      <Button size="md" variant="ghost" onPress={() => toasts.close()}>
        Close all
      </Button>
    </View>
  );
}

const meta = {
  title: 'Feedback/Toast',
  component: Demo,
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
