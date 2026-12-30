import type { Meta, StoryObj } from '@storybook/react-native';
import { Plus, SquarePen } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { FloatingActionButton } from './floating-action-button';

function States() {
  const [extended, setExtended] = useState(true);
  const [shown, setShown] = useState(true);
  return (
    <View className="h-80 gap-3">
      <Button variant="secondary" onPress={() => setExtended(!extended)}>
        {extended ? 'Fold the words' : 'Unfold the words'}
      </Button>
      <Button variant="secondary" onPress={() => setShown(!shown)}>
        {shown ? 'Hide' : 'Show'}
      </Button>
      <FloatingActionButton
        icon={<SquarePen />}
        label="Compose"
        extended={extended}
        shown={shown}
        safeArea={false}
      />
    </View>
  );
}

const meta = {
  title: 'Navigation/FloatingActionButton',
  component: FloatingActionButton,
  args: { icon: <Plus />, 'aria-label': 'Add', safeArea: false },
  decorators: [
    (Story) => (
      <View className="h-48">
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof FloatingActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', size: 'md' } };
export const Foldable: Story = { render: () => <States /> };
