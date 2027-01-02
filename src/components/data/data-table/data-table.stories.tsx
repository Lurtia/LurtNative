import type { Meta, StoryObj } from '@storybook/react-native';
import { useState } from 'react';

import { Button } from '../../forms/button';
import { Badge } from '../badge';
import { DataTable, type DataTableColumn, type DataTableProps } from './data-table';

interface Member {
  id: string;
  name: string;
  role: string;
  status: 'Active' | 'Invited';
  seats: number;
}

const members: Member[] = [
  'Anna Kowalska',
  'Marek Nowak',
  'Julia Sikora',
  'Piotr Wilk',
  'Ola Zielińska',
  'Tomek Lis',
  'Kasia Mazur',
].map((name, index) => ({
  id: String(index),
  name,
  role: ['Admin', 'Developer', 'Designer'][index % 3]!,
  status: index % 3 === 2 ? 'Invited' : 'Active',
  seats: (index * 7) % 10,
}));

const columns: DataTableColumn<Member>[] = [
  { id: 'name', header: 'Name', value: (row) => row.name, sortable: true },
  { id: 'role', header: 'Role', value: (row) => row.role, filter: true, sortable: true },
  {
    id: 'status',
    header: 'Status',
    value: (row) => row.status,
    filter: true,
    cell: (row) => (
      <Badge tone={row.status === 'Active' ? 'success' : 'warning'}>{row.status}</Badge>
    ),
  },
  { id: 'seats', header: 'Seats', value: (row) => row.seats, sortable: true, align: 'end' },
];

function Members(props: Partial<DataTableProps<Member>>) {
  return (
    <DataTable
      aria-label="Members"
      title="Members"
      columns={columns}
      rows={members}
      getRowKey={(row) => row.id}
      pageSize={5}
      {...props}
    />
  );
}

function Selecting() {
  const [rows, setRows] = useState(members);
  return (
    <Members
      rows={rows}
      selectable
      bulkActions={(keys, clear) => (
        <Button
          size="md"
          variant="secondary"
          onPress={() => {
            setRows(rows.filter((row) => !keys.includes(row.id)));
            clear();
          }}
        >
          Remove
        </Button>
      )}
    />
  );
}

const meta: Meta<typeof Members> = { title: 'Data/DataTable', component: Members };
export default meta;

type Story = StoryObj<typeof Members>;

export const Default: Story = {};
export const Selection: Story = { render: () => <Selecting /> };
export const Loading: Story = { args: { loading: true } };
export const Failed: Story = { args: { error: true, onRetry: () => {} } };
export const Empty: Story = { args: { rows: [] } };
