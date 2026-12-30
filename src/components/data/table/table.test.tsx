import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { Checkbox } from '../../forms/checkbox';
import { Table, TableBody, TableHeader, type TableProps } from './table';
import { TableCell, TableHead } from './table-cell';
import { TableContainer, TableEmpty, TableSelectionBar } from './table-container';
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

test('selects all the rows, also those a component of the caller draws', async () => {
  const onSelectedKeysChange = jest.fn();
  function Person({ id, disabled }: { id: string; disabled?: boolean }) {
    return (
      <TableRow value={id} {...(disabled && { disabled })}>
        <TableCell>{id}</TableCell>
      </TableRow>
    );
  }
  const table = (ids: string[]) => (
    <Table
      aria-label="Members"
      layout="table"
      renderCheckbox={(checkbox) => <Checkbox {...checkbox} />}
      onSelectedKeysChange={onSelectedKeysChange}
    >
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {ids.map((id) => (
          <Person key={id} id={id} disabled={id === 'ewa'} />
        ))}
      </TableBody>
    </Table>
  );
  const view = await render(table(['anna', 'marek', 'ewa']));
  const all = () => screen.getByRole('checkbox', { name: 'Select all rows' });

  await fireEvent.press(all());
  expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['anna', 'marek']);

  // A row that is on its way out is no longer one of all.
  await fireEvent.press(all());
  await view.rerender(table(['anna', 'ewa']));
  await fireEvent.press(all());
  expect(onSelectedKeysChange).toHaveBeenLastCalledWith(['anna']);
});

test('keeps the cells as it starts to scroll sideways', async () => {
  const gone = jest.fn();
  function Probe() {
    useEffect(() => gone, []);
    return <Text>Probe</Text>;
  }
  await render(
    <Table aria-label="Wide" testID="table" layout="table">
      <TableHeader>
        <TableRow>
          <TableHead>A</TableHead>
          <TableHead>B</TableHead>
          <TableHead>C</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>
            <Probe />
          </TableCell>
          <TableCell>b</TableCell>
          <TableCell>c</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
  const resize = (width: number) =>
    fireEvent(screen.getByTestId('table'), 'layout', {
      nativeEvent: { layout: { width, height: 100 } },
    });

  await resize(2000);
  await resize(200);
  await resize(2000);

  expect(gone).not.toHaveBeenCalled();
});

test('puts the selection bar away while the rows are loading or lost', async () => {
  jest.useFakeTimers();
  const table = (state: { loading?: boolean; error?: React.ReactNode }) => (
    <TableContainer>
      <TableSelectionBar count={1} />
      <Table aria-label="Members">
        <TableBody {...state}>
          <TableRow value="anna">
            <TableCell>Anna</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
  const bar = () => screen.queryByText('1 selected on this page');
  const settle = () => act(async () => jest.advanceTimersByTime(600));
  const view = await render(table({}));
  expect(bar()).toBeOnTheScreen();

  await view.rerender(table({ loading: true }));
  await settle();
  expect(bar()).toBeNull();

  await view.rerender(table({}));
  await settle();
  expect(bar()).toBeOnTheScreen();

  await view.rerender(table({ error: <TableEmpty tone="danger" title="No connection" /> }));
  await settle();
  expect(bar()).toBeNull();
});

test('takes the words of the sort buttons', async () => {
  await render(
    <Members
      layout="table"
      sortByLabel={(column) => `Sortuj według: ${column}`}
      sortStateLabels={{ none: 'Bez sortowania', ascending: 'rosnąco' }}
    />,
  );
  const sort = screen.getByRole('button', { name: 'Sortuj według: Name' });
  expect(sort.props.accessibilityValue).toEqual({ text: 'Bez sortowania' });

  await fireEvent.press(sort);

  expect(sort.props.accessibilityValue).toEqual({ text: 'rosnąco' });
});

test('takes the words of the sort buttons over cards', async () => {
  await render(<Members layout="cards" sortByLabel={(column) => `Sortuj: ${column}`} />);

  expect(screen.getByRole('button', { name: 'Sortuj: Name' })).toBeOnTheScreen();
});
