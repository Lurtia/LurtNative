import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Text } from '../../typography/text';
import { FilterBar, type FilterField, type FilterValues } from './filter-bar';
import { FilterChip } from './filter-chip';

const fields: FilterField[] = [
  {
    id: 'status',
    label: 'Status',
    options: [
      { value: 'backlog', label: 'Backlog', count: 12 },
      { value: 'progress', label: 'In progress', count: 5 },
      { value: 'review', label: 'In review', count: 3 },
      { value: 'done', label: 'Done', count: 28 },
    ],
  },
  {
    id: 'assignee',
    label: 'Assignee',
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'grace', label: 'Grace Hopper' },
      { value: 'alan', label: 'Alan Turing', disabled: true },
    ],
  },
  {
    id: 'due',
    label: 'Due date',
    multiple: false,
    options: [
      { value: 'overdue', label: 'Overdue' },
      { value: 'week', label: 'Due this week' },
    ],
  },
];

const meta = { title: 'Data/FilterBar' } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function Playable({ wrap }: { wrap?: boolean }) {
  const [value, setValue] = useState<FilterValues>({});
  return (
    <View className="w-full gap-4">
      <FilterBar
        fields={fields}
        value={value}
        onValueChange={setValue}
        {...(wrap !== undefined && { wrap })}
      />
      <Text size="sm" tone="muted">
        {JSON.stringify(value)}
      </Text>
    </View>
  );
}

export const Playground: Story = { render: () => <Playable /> };

export const Wrapped: Story = { render: () => <Playable wrap /> };

export const Active: Story = {
  render: () => (
    <FilterBar
      fields={fields}
      defaultValue={{ status: ['progress'], assignee: ['ada', 'grace'] }}
    />
  ),
};

export const Disabled: Story = {
  render: () => <FilterBar disabled fields={fields} defaultValue={{ status: ['done'] }} />,
};

export const ChipStates: Story = {
  render: () => (
    <View className="items-start gap-3">
      <FilterChip label="Status" />
      <FilterChip label="Status" value="Done" onRemove={() => {}} />
      <FilterChip label="Status" disabled />
      <FilterChip label="Status" value="Done" onRemove={() => {}} disabled />
    </View>
  ),
};
