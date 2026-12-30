import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Card } from '../../data/card';
import { Text } from '../../typography/text';
import { Stack, StackItem } from './stack';

function Items({ direction, gap }: Pick<Parameters<typeof Stack>[0], 'direction' | 'gap'>) {
  const [items, setItems] = useState([1, 2, 3]);
  return (
    <Stack gap={16}>
      <Stack direction={direction} gap={gap}>
        {items.map((item) => (
          <StackItem key={item}>
            <Card>
              <Text size="md">{`Item ${item}`}</Text>
            </Card>
          </StackItem>
        ))}
      </Stack>
      <Stack direction="horizontal" gap={8}>
        <Button variant="secondary" onPress={() => setItems((now) => [...now, Date.now() % 1000])}>
          Add
        </Button>
        <Button variant="secondary" onPress={() => setItems((now) => now.slice(1))}>
          Remove first
        </Button>
      </Stack>
    </Stack>
  );
}

const meta = {
  title: 'Layout/Stack',
  component: Stack,
  args: { direction: 'vertical', gap: 8 },
  argTypes: {
    direction: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    gap: { control: 'select', options: [4, 8, 12, 16, 24, 32] },
  },
  render: ({ direction, gap }) => <Items direction={direction} gap={gap} />,
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
