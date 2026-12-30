import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Heading, Text } from '../../typography/text';
import { SplitView, SplitViewDetail, SplitViewPrimary, useSplitView } from './split-view';

const people = ['Ada', 'Grace', 'Alan'];

function Detail({ name }: { name?: string }) {
  const { narrow, setOpen } = useSplitView();
  return (
    <View className="items-start gap-3 p-4">
      {narrow && (
        <Button variant="secondary" onPress={() => setOpen(false)}>
          Back
        </Button>
      )}
      <Heading level="h4">{name ?? 'Nobody picked'}</Heading>
      <Text size="md" tone="muted">
        {name ? `What ${name} wrote.` : 'Pick a name from the list.'}
      </Text>
    </View>
  );
}

function Mail({ breakpoint }: { breakpoint?: number }) {
  const [name, setName] = useState<string>();
  return (
    <View className="h-96">
      <SplitView
        breakpoint={breakpoint}
        open={name !== undefined}
        onOpenChange={(open) => !open && setName(undefined)}
      >
        <SplitViewPrimary className="gap-2 p-4">
          {people.map((person) => (
            <Button
              key={person}
              variant={person === name ? 'soft' : 'secondary'}
              onPress={() => setName(person)}
            >
              {person}
            </Button>
          ))}
        </SplitViewPrimary>
        <SplitViewDetail contentKey={name}>
          <Detail name={name} />
        </SplitViewDetail>
      </SplitView>
    </View>
  );
}

const meta = {
  title: 'Layout/SplitView',
  component: SplitView,
  args: { children: null },
} satisfies Meta<typeof SplitView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Adaptive: Story = { render: () => <Mail /> };
export const OneAtATime: Story = { render: () => <Mail breakpoint={10000} /> };
