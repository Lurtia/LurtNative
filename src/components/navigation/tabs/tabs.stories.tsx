import type { Meta, StoryObj } from '@storybook/react-native';
import { Bell, Inbox } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Tab, Tabs, TabsList, TabsPanel, type TabsVariant } from './tabs';

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  args: { variant: 'underline' as TabsVariant, children: null },
  argTypes: { variant: { control: 'inline-radio', options: ['underline', 'pill'] } },
  render: ({ variant }) => (
    <Tabs variant={variant}>
      <TabsList aria-label="Project">
        <Tab value="overview">Overview</Tab>
        <Tab value="activity">Activity</Tab>
        <Tab value="settings">Settings</Tab>
        <Tab value="billing" disabled>
          Billing
        </Tab>
      </TabsList>
      <TabsPanel value="overview">
        <Text size="md">Twelve tasks are open, three of them due this week.</Text>
      </TabsPanel>
      <TabsPanel value="activity" className="gap-2">
        <Text size="md">Anna closed two tasks.</Text>
        <Text size="md">Marek added a file.</Text>
        <Text size="md">Ola commented on the plan.</Text>
      </TabsPanel>
      <TabsPanel value="settings">
        <Text size="md">Nothing to set up yet.</Text>
      </TabsPanel>
    </Tabs>
  ),
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Pill: Story = { args: { variant: 'pill' } };

export const Icons: Story = {
  render: () => (
    <Tabs variant="pill">
      <TabsList aria-label="Mail">
        <Tab value="inbox">
          <Inbox />
          Inbox
        </Tab>
        <Tab value="alerts">
          <Bell />
          Alerts
        </Tab>
      </TabsList>
    </Tabs>
  ),
};

/** The row scrolls sideways, and the selected tab is brought into view. */
export const LongList: Story = {
  render: () => (
    <Tabs>
      <TabsList aria-label="Months">
        {[
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
        ].map((month) => (
          <Tab key={month} value={month}>
            {month}
          </Tab>
        ))}
      </TabsList>
    </Tabs>
  ),
};

function Changing() {
  const [count, setCount] = useState(2);
  return (
    <View className="gap-4">
      <Button onPress={() => setCount((now) => (now === 2 ? 4 : 2))}>Add or remove tabs</Button>
      <Tabs>
        <TabsList aria-label="Files">
          {Array.from({ length: count }, (_, index) => (
            <Tab key={index} value={String(index)}>{`File ${index + 1}`}</Tab>
          ))}
        </TabsList>
      </Tabs>
    </View>
  );
}

export const ChangingContent: Story = { render: () => <Changing /> };
