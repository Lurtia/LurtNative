import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, IconButton } from '../../forms/button';
import { Text } from '../../typography/text';
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
  type CollapsibleVariant,
} from './collapsible';
import { Ellipsis } from 'lucide-react-native';

const variants: CollapsibleVariant[] = ['inline', 'tile', 'card'];
const content =
  'The content opens under its header, and what is below moves down with it. It closes the same way.';

const meta = {
  title: 'Data/Collapsible',
  component: Collapsible,
  args: { title: 'Details', variant: 'card', disabled: false, children: content },
  argTypes: { variant: { control: 'inline-radio', options: variants } },
} satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <View className="gap-4">
      {variants.map((variant) => (
        <Collapsible key={variant} variant={variant} title={variant}>
          {content}
        </Collapsible>
      ))}
    </View>
  ),
};

export const OwnTriggers: Story = {
  render: () => (
    <View className="gap-6">
      <Collapsible className="gap-2">
        <CollapsibleTrigger>Show more</CollapsibleTrigger>
        <CollapsiblePanel>{content}</CollapsiblePanel>
      </Collapsible>
      <Collapsible className="gap-2">
        <CollapsibleTrigger variant="row">Advanced settings</CollapsibleTrigger>
        <CollapsiblePanel>{content}</CollapsiblePanel>
      </Collapsible>
      <Collapsible className="gap-2">
        <CollapsibleTrigger
          render={
            <IconButton variant="ghost" aria-label="More">
              <Ellipsis />
            </IconButton>
          }
        />
        <CollapsiblePanel>{content}</CollapsiblePanel>
      </Collapsible>
    </View>
  ),
};

function Growing() {
  const [lines, setLines] = useState(1);
  return (
    <Collapsible variant="card" title="Content that changes" defaultOpen>
      <View className="gap-2">
        {Array.from({ length: lines }, (_, line) => (
          <Text key={line} size="md" tone="muted">
            Line {line + 1}
          </Text>
        ))}
        <View className="flex-row gap-2">
          <Button variant="secondary" onPress={() => setLines(lines + 1)}>
            More
          </Button>
          <Button variant="ghost" onPress={() => setLines(Math.max(1, lines - 1))}>
            Less
          </Button>
        </View>
      </View>
    </Collapsible>
  );
}

export const ChangingContent: Story = { render: () => <Growing /> };
