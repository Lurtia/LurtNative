import {
  Avatar,
  Badge,
  Button,
  DataTable,
  IconButton,
  TablePerson,
  useToastManager,
  type AvatarColor,
  type DataTableColumn,
} from '@lurtia/lurt-native';
import { Ellipsis } from 'lucide-react-native';
import { useState } from 'react';

interface Member {
  id: string;
  name: string;
  color: AvatarColor;
  role: string;
  status: 'Active' | 'Invited';
  projects: number;
}

const colors: AvatarColor[] = ['blue', 'violet', 'pink', 'green', 'amber', 'cyan'];

const everyone: Member[] = [
  'Anna Kowalska',
  'Marek Nowak',
  'Julia Sikora',
  'Piotr Wilk',
  'Ola Zielińska',
  'Tomek Lis',
  'Kasia Mazur',
  'Jan Kruk',
  'Ewa Sowa',
  'Adam Bąk',
  'Zofia Dudek',
  'Olek Czarnecki',
].map((name, index) => ({
  id: String(index),
  name,
  color: colors[index % colors.length]!,
  role: ['Admin', 'Developer', 'Designer'][index % 3]!,
  status: index % 4 === 2 ? 'Invited' : 'Active',
  projects: (index * 7) % 11,
}));

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

const columns: DataTableColumn<Member>[] = [
  {
    id: 'name',
    header: 'Name',
    value: (row) => row.name,
    sortable: true,
    width: 'minmax(0,2fr)',
    cell: (row) => (
      <TablePerson
        avatar={<Avatar size="lg" color={row.color} initials={initialsOf(row.name)} />}
        name={row.name}
      />
    ),
  },
  { id: 'role', header: 'Role', value: (row) => row.role, sortable: true, filter: true },
  {
    id: 'status',
    header: 'Status',
    value: (row) => row.status,
    filter: true,
    cell: (row) => (
      <Badge tone={row.status === 'Active' ? 'success' : 'warning'}>{row.status}</Badge>
    ),
  },
  {
    id: 'projects',
    header: 'Projects',
    value: (row) => row.projects,
    sortable: true,
    align: 'end',
  },
];

export function DataTables() {
  const [rows, setRows] = useState(everyone);
  const toast = useToastManager();
  return (
    <DataTable
      aria-label="Members"
      title="Members"
      description="Everyone in the workspace."
      columns={columns}
      rows={rows}
      getRowKey={(row) => row.id}
      pageSize={5}
      selectable
      onRowPress={(row) => toast.add({ title: row.name, description: row.role })}
      actions={
        rows.length < everyone.length ? (
          <Button size="md" variant="secondary" onPress={() => setRows(everyone)}>
            Restore
          </Button>
        ) : undefined
      }
      rowActions={(row) => (
        <IconButton
          size="md"
          variant="ghost-neutral"
          aria-label={`Actions for ${row.name}`}
          onPress={() => toast.add({ title: `Actions for ${row.name}` })}
        >
          <Ellipsis />
        </IconButton>
      )}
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
