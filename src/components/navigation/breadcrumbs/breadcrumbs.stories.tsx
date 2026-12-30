import type { Meta, StoryObj } from '@storybook/react-native';
import { House } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../forms/button';
import { Breadcrumb, Breadcrumbs } from './breadcrumbs';

const path = ['Home', 'Projects', 'Website', 'Design', 'Logo'];

function Walk() {
  const [depth, setDepth] = useState(3);
  return (
    <View className="gap-4">
      <Breadcrumbs>
        {path.slice(0, depth).map((name, index) => (
          <Breadcrumb
            key={name}
            icon={index === 0 ? <House /> : undefined}
            current={index === depth - 1}
            onPress={() => setDepth(index + 1)}
          >
            {name}
          </Breadcrumb>
        ))}
      </Breadcrumbs>
      <Button
        variant="secondary"
        disabled={depth === path.length}
        onPress={() => setDepth(depth + 1)}
      >
        Go deeper
      </Button>
    </View>
  );
}

const meta = {
  title: 'Navigation/Breadcrumbs',
  component: Breadcrumbs,
  args: { children: null },
  render: () => <Walk />,
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
