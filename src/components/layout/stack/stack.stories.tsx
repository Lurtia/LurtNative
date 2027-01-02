import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Card } from '../../data/card';
import { Text } from '../../typography/text';
import { Stack, StackItem } from './stack';

function Items({ orientation, gap }: Pick<Parameters<typeof Stack>[0], 'orientation' | 'gap'>) {
  const [items, setItems] = useState([1, 2, 3]);
  return (
    <Stack gap={16}>
      <Stack orientation={orientation} gap={gap}>
        {items.map((item) => (
          <StackItem key={item}>
            <Card>
              <Text size="md">{`Item ${item}`}</Text>
            </Card>
          </StackItem>
        ))}
      </Stack>
      <Stack orientation="horizontal" gap={8}>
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
  args: { orientation: 'vertical', gap: 8 },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    gap: { control: 'select', options: [4, 8, 12, 16, 24, 32] },
  },
  render: ({ orientation, gap }) => <Items orientation={orientation} gap={gap} />,
} satisfies Meta<typeof Stack>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
