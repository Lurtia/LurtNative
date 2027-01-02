import type { Meta, StoryObj } from '@storybook/react-native';
import { Search, SquarePen } from 'lucide-react-native';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '../../data/card';
import { IconButton } from '../../forms/button';
import { Text } from '../../typography/text';
import { AppBar, AppBarLargeTitle } from './app-bar';
import { useAppBarScroll } from './use-app-bar-scroll';

const actions = (
  <>
    <IconButton variant="ghost-neutral" size="md" aria-label="Search">
      <Search />
    </IconButton>
    <IconButton variant="ghost-neutral" size="md" aria-label="New message">
      <SquarePen />
    </IconButton>
  </>
);

function Large() {
  const scroll = useAppBarScroll();
  return (
    <View className="h-[480px]">
      <AppBar title="Inbox" large scroll={scroll} safeArea={false} actions={actions} />
      <Animated.ScrollView
        onScroll={scroll.onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ padding: 16, gap: 8 }}
      >
        <AppBarLargeTitle description="3 unread" scroll={scroll}>
          Inbox
        </AppBarLargeTitle>
        {Array.from({ length: 12 }, (_, index) => (
          <Card key={index}>
            <Text size="md">{`Message ${index + 1}`}</Text>
          </Card>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const meta = {
  title: 'Navigation/AppBar',
  component: AppBar,
  args: { title: 'Settings' },
} satisfies Meta<typeof AppBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

export const WithBack: Story = {
  args: { title: 'Ada Lovelace', description: 'online', onBack: () => {}, actions },
};

export const LargeTitle: Story = { render: () => <Large /> };
