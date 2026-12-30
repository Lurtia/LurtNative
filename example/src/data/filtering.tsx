import { FilterBar, Text, type FilterField, type FilterValues } from '@lurtia/lurt-native';
import { useState } from 'react';

import { Demo } from './demo';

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

export function FilterBars() {
  const [value, setValue] = useState<FilterValues>({});
  return (
    <>
      <Demo title="Filters">
        <FilterBar fields={fields} value={value} onValueChange={setValue} />
        <Text size="sm" tone="muted">
          {JSON.stringify(value)}
        </Text>
      </Demo>
      <Demo title="Wrapped">
        <FilterBar fields={fields} wrap defaultValue={{ status: ['progress', 'done'] }} />
      </Demo>
      <Demo title="Disabled">
        <FilterBar fields={fields} disabled defaultValue={{ status: ['done'] }} />
      </Demo>
    </>
  );
}
