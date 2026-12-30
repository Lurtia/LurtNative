import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { Checkbox } from '../../forms/checkbox';
import { Table, TableBody, TableHeader, type TableProps } from './table';
import { TableCell, TableHead } from './table-cell';
import { TableEmpty, TableSelectionBar } from './table-container';
import { TableRow } from './table-row';

const people = [
  { id: 'anna', name: 'Anna Kowalska', role: 'Admin' },
  { id: 'marek', name: 'Marek Nowak', role: 'Developer' },
];

function Members({ onOpen, ...props }: Partial<TableProps> & { onOpen?: (id: string) => void }) {
  const [list, setList] = useState(people);
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <>
      <TableSelectionBar count={selected.length} />
      <Table
        aria-label="Members"
        renderCheckbox={(checkbox) => <Checkbox {...checkbox} />}
        selectedKeys={selected}
        onSelectedKeysChange={setSelected}
        {...props}
      >
        <TableHeader>
          <TableRow>
            <TableHead column="name">Name</TableHead>
            <TableHead>Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody empty={<TableEmpty title="No members" />}>
          {list.map((person) => (
            <TableRow
              key={person.id}
              value={person.id}
              label={person.name}
              {...(onOpen && { onPress: () => onOpen(person.id) })}
            >
              <TableCell>{person.name}</TableCell>
              <TableCell>{person.role}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Text onPress={() => setList([])}>Remove all</Text>
    </>
  );
}

afterEach(() => jest.useRealTimers());

test('selects a row, then all rows, and counts them', async () => {
  await render(<Members layout="table" />);

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Select Marek Nowak' }));
  expect(screen.getByText('1 selected on this page')).toBeOnTheScreen();
  expect(screen.getByRole('checkbox', { name: 'Select all rows' })).toBePartiallyChecked();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Select all rows' }));
  expect(screen.getByText('2 selected on this page')).toBeOnTheScreen();
});

test('cycles the sort of a column and reports it', async () => {
  const onSortChange = jest.fn();
  await render(<Members layout="table" onSortChange={onSortChange} />);
  const sort = screen.getByRole('button', { name: 'Sort by Name' });

  await fireEvent.press(sort);
  expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'ascending' });
  await fireEvent.press(sort);
  expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'descending' });
  await fireEvent.press(sort);
  expect(onSortChange).toHaveBeenLastCalledWith(null);
});

test('shows each row as a card with its column names', async () => {
  const onOpen = jest.fn();
  await render(<Members layout="cards" onOpen={onOpen} />);

  expect(screen.getByLabelText('Role: Developer')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Sort by Name' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Anna Kowalska'));
  expect(onOpen).toHaveBeenCalledWith('anna');
});

test('says that there is nothing in place of the rows', async () => {
  jest.useFakeTimers();
  await render(<Members layout="cards" />);

  await fireEvent.press(screen.getByText('Remove all'));
  await act(async () => jest.advanceTimersByTime(600));

  expect(screen.getByText('No members')).toBeOnTheScreen();
  expect(screen.queryByText('Anna Kowalska')).toBeNull();
});
