import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Skeleton } from './skeleton';
import { SkeletonContent } from './skeleton-content';

function Content() {
  const [loading, setLoading] = useState(true);
  return (
    <View className="w-full gap-4">
      <Button size="md" variant="secondary" onPress={() => setLoading(!loading)}>
        {loading ? 'Show the content' : 'Load again'}
      </Button>
      <SkeletonContent
        loading={loading}
        skeleton={
          <View className="flex-row gap-3">
            <Skeleton shape="circle" />
            <View className="flex-1 gap-2">
              <Skeleton shape="title" />
              <Skeleton />
              <Skeleton className="w-2/3" />
            </View>
          </View>
        }
      >
        <View className="gap-1">
          <Text size="lg" weight="semibold">
            Sam Carter
          </Text>
          <Text size="md" tone="muted">
            Joined the team in March.
          </Text>
        </View>
      </SkeletonContent>
    </View>
  );
}

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  args: { shape: 'text' },
  argTypes: {
    shape: { control: 'inline-radio', options: ['text', 'title', 'circle', 'button', 'block'] },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const WithContent: Story = { render: () => <Content /> };
