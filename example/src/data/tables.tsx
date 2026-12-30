import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TablePerson,
  TableRow,
  TableSelectionBar,
  TableToolbar,
  TextField,
  type AvatarColor,
  type BadgeProps,
  type TableSort,
} from '@lurtia/lurt-native';
import { Ellipsis, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

interface Member {
  id: string;
  name: string;
  color: AvatarColor;
  role: string;
  active: string;
  /** Minutes since last active, for sorting. */
  ago: number;
  status: string;
  tone: NonNullable<BadgeProps['tone']>;
}

const members: Member[] = [
  {
    id: 'anna',
    name: 'Anna Kowalska',
    color: 'blue',
    role: 'Admin',
    active: 'Just now',
    ago: 0,
    status: 'Active',
    tone: 'success',
  },
  {
    id: 'marek',
    name: 'Marek Nowak',
    color: 'violet',
    role: 'Developer',
    active: '2 hours ago',
    ago: 120,
    status: 'Active',
    tone: 'success',
  },
  {
    id: 'julia',
    name: 'Julia Sikora',
    color: 'pink',
    role: 'Designer',
    active: 'Yesterday',
    ago: 1440,
    status: 'Invited',
    tone: 'warning',
  },
  {
    id: 'piotr',
    name: 'Piotr Wilk',
    color: 'green',
    role: 'Viewer',
    active: '3 weeks ago',
    ago: 30240,
    status: 'Away',
    tone: 'neutral',
  },
];

const columns = 'minmax(0,300fr) minmax(0,160fr) minmax(0,160fr) minmax(0,150fr) 72px';

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

const header = (
  <TableHeader>
    <TableRow>
      <TableHead column="name">Member</TableHead>
      <TableHead column="role">Role</TableHead>
      <TableHead column="ago">Last active</TableHead>
      <TableHead>Status</TableHead>
      <TableHead aria-label="Actions" />
    </TableRow>
  </TableHeader>
);

const bar = <View className="h-3 w-24 rounded-full bg-row-hover" />;
const skeleton = [1, 2, 3, 4].map((row) => (
  <TableRow key={row}>
    <TableCell>{bar}</TableCell>
    <TableCell>{bar}</TableCell>
    <TableCell>{bar}</TableCell>
    <TableCell>{bar}</TableCell>
    <TableCell />
  </TableRow>
));

type State = 'rows' | 'loading' | 'error';

export function Tables() {
  const [list, setList] = useState(members);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>(['marek']);
  const [sort, setSort] = useState<TableSort | null>({ column: 'name', direction: 'ascending' });
  const [state, setState] = useState<State>('rows');

  const rows = list.filter((member) => member.name.toLowerCase().includes(query.toLowerCase()));
  if (sort) {
    const column = sort.column as 'name' | 'role' | 'ago';
    const sign = sort.direction === 'ascending' ? 1 : -1;
    rows.sort((a, b) =>
      column === 'ago' ? sign * (a.ago - b.ago) : sign * a[column].localeCompare(b[column]),
    );
  }

  return (
    <View className="w-full gap-3">
      <View className="flex-row flex-wrap gap-2">
        {(['rows', 'loading', 'error'] as const).map((next) => (
          <Button key={next} size="md" variant="secondary" onPress={() => setState(next)}>
            Show {next}
          </Button>
        ))}
      </View>
      <TableContainer>
        <TableToolbar title="Members" description="People with access to this workspace.">
          <Button size="md" leftIcon={<Plus />} onPress={() => setList(members)}>
            Restore
          </Button>
        </TableToolbar>
        <View className="px-1 pb-3">
          <TextField
            size="md"
            aria-label="Search members"
            placeholder="Search members"
            value={query}
            onValueChange={setQuery}
          />
        </View>
        <TableSelectionBar count={selected.length}>
          <Button size="md" variant="ghost" onPress={() => setSelected([])}>
            Clear
          </Button>
          <Button
            size="md"
            variant="danger"
            onPress={() => {
              setList(list.filter((member) => !selected.includes(member.id)));
              setSelected([]);
            }}
          >
            Remove
          </Button>
        </TableSelectionBar>
        <Table
          aria-label="Members"
          columns={columns}
          sort={sort}
          onSortChange={setSort}
          renderCheckbox={(checkbox) => <Checkbox size="md" {...checkbox} />}
          selectedKeys={selected}
          onSelectedKeysChange={setSelected}
        >
          {header}
          <TableBody
            loading={state === 'loading'}
            skeleton={skeleton}
            error={
              state === 'error' ? (
                <TableEmpty
                  tone="danger"
                  title="Couldn't load members"
                  description="Check your connection and try again."
                  action={
                    <Button size="md" variant="secondary" onPress={() => setState('rows')}>
                      Try again
                    </Button>
                  }
                />
              ) : null
            }
            empty={
              <TableEmpty
                title="No members found"
                description="Try a different name or clear the search."
                action={
                  <Button size="md" variant="secondary" onPress={() => setQuery('')}>
                    Clear search
                  </Button>
                }
              />
            }
          >
            {rows.map((member) => (
              <TableRow key={member.id} value={member.id} label={member.name}>
                <TableCell>
                  <TablePerson
                    avatar={
                      <Avatar size="lg" color={member.color} initials={initials(member.name)} />
                    }
                    name={member.name}
                    description={`${member.id}@lurt.dev`}
                  />
                </TableCell>
                <TableCell>{member.role}</TableCell>
                <TableCell>{member.active}</TableCell>
                <TableCell>
                  <Badge dot tone={member.tone}>
                    {member.status}
                  </Badge>
                </TableCell>
                <TableCell align="end">
                  <IconButton variant="ghost-neutral" aria-label={`Actions for ${member.name}`}>
                    <Ellipsis />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <TableFooter summary={`Showing ${rows.length} of ${list.length} members`} />
      </TableContainer>
    </View>
  );
}
