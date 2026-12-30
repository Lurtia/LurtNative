import type { Meta, StoryObj } from '@storybook/react-native';
import { View } from 'react-native';

import { cn } from '../../../lib/cn';
import { Text } from '../../typography/text';
import { ScrollArea } from './scroll-area';

const files = [
  ['Roadmap.pdf', '2.4 MB'],
  ['Brand guide', '12 files'],
  ['Budget.xlsx', '380 KB'],
  ['Interview notes', '18 KB'],
  ['Homepage.fig', '24 MB'],
  ['Release plan', '96 KB'],
  ['Archive.zip', '1.2 GB'],
] as const;

function Files() {
  return (
    <View className="gap-0.5">
      {files.map(([name, size], index) => (
        <View
          key={name}
          className={cn(
            'min-h-12 flex-row items-center justify-between gap-3 rounded-xs bg-row ps-4 pe-3.5',
            index === 0 && 'rounded-t-[16px]',
            index === files.length - 1 && 'rounded-b-[16px]',
          )}
        >
          <Text size="md" weight="medium">
            {name}
          </Text>
          <Text size="xs" tone="muted">
            {size}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Tiles() {
  return (
    <View className="flex-row gap-2">
      {files.map(([name, size]) => (
        <View key={name} className="h-30 w-34 justify-end rounded-lg bg-row p-4">
          <Text size="md" weight="medium" numberOfLines={1}>
            {name}
          </Text>
          <Text size="xs" tone="muted">
            {size}
          </Text>
        </View>
      ))}
    </View>
  );
}

const meta = {
  title: 'Data/ScrollArea',
  component: ScrollArea,
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {
  render: () => (
    <ScrollArea aria-label="Files" className="h-64">
      <Files />
    </ScrollArea>
  ),
};

export const Horizontal: Story = {
  render: () => (
    <ScrollArea aria-label="Folders" orientation="horizontal">
      <Tiles />
    </ScrollArea>
  ),
};

export const Both: Story = {
  render: () => (
    <ScrollArea aria-label="Folders" orientation="both" className="h-48">
      <View className="gap-2">
        <Tiles />
        <Tiles />
      </View>
    </ScrollArea>
  ),
};

export const WithoutSurface: Story = {
  render: () => (
    <ScrollArea aria-label="Files" surface={false} className="h-64">
      <Files />
    </ScrollArea>
  ),
};
