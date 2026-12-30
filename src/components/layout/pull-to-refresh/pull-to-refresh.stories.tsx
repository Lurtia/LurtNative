import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Text } from '../../typography/text';
import { PullToRefresh } from './pull-to-refresh';

function Feed() {
  const [loads, setLoads] = useState(0);
  return (
    <View className="h-96">
      <PullToRefresh
        onRefresh={async () => {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          setLoads((now) => now + 1);
        }}
      >
        <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
          <Text size="md">{`Pull down. Loaded ${loads} times.`}</Text>
        </ScrollView>
      </PullToRefresh>
    </View>
  );
}

const meta = {
  title: 'Layout/PullToRefresh',
  component: PullToRefresh,
  args: { children: <ScrollView />, onRefresh: () => {} },
  render: () => <Feed />,
} satisfies Meta<typeof PullToRefresh>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
