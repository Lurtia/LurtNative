import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { DataTable, type DataTableColumn, type DataTableProps } from './data-table';
import { filterRows, sortRows } from './data-table-model';

interface Member {
  id: string;
  name: string;
  role: string;
  seats: number | null;
}

const members: Member[] = [
  { id: 'anna', name: 'Anna Kowalska', role: 'Admin', seats: 3 },
  { id: 'marek', name: 'Marek Nowak', role: 'Developer', seats: null },
  { id: 'julia', name: 'Julia Sikora', role: 'Developer', seats: 1 },
];

const columns: DataTableColumn<Member>[] = [
  { id: 'name', header: 'Name', value: (row) => row.name, sortable: true },
  { id: 'role', header: 'Role', value: (row) => row.role, filter: true },
  { id: 'seats', header: 'Seats', value: (row) => row.seats, sortable: true, align: 'end' },
];

const table = (props: Partial<DataTableProps<Member>> = {}) => (
  <DataTable
    aria-label="Members"
    columns={columns}
    rows={members}
    getRowKey={(row) => row.id}
    {...props}
  />
);

test('keeps rows without a value at the end, whichever way it sorts', () => {
  for (const direction of ['ascending', 'descending'] as const) {
    const sorted = sortRows(members, columns, { column: 'seats', direction });
    expect(sorted.at(-1)!.id).toBe('marek');
  }
});

test('searches and filters together', () => {
  const found = filterRows(members, columns, 'a', { role: ['Developer'] });
  expect(found.map((row) => row.id)).toEqual(['marek', 'julia']);
  expect(filterRows(members, columns, 'sik', { role: ['Admin'] })).toHaveLength(0);
});

test('searches, says that nothing matches and clears', async () => {
  const onQueryChange = jest.fn();
  await render(table({ onQueryChange }));
  await fireEvent.changeText(screen.getByLabelText('Search'), 'zzz');
  expect(onQueryChange).toHaveBeenLastCalledWith('zzz');
  expect(screen.getByText('No matches')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Clear search and filters' }));
  expect(screen.getByText('Anna Kowalska')).toBeOnTheScreen();
});

test('sorts from the buttons above the cards of a phone', async () => {
  const onSortChange = jest.fn();
  await render(table({ onSortChange, stackBelow: 2000 }));
  await fireEvent.press(screen.getByRole('button', { name: 'Sort by Name' }));
  expect(onSortChange).toHaveBeenLastCalledWith({ column: 'name', direction: 'ascending' });
  expect(screen.getByLabelText('Role: Admin')).toBeOnTheScreen();
  // Cards have no header row: the column names stand in each card.
  expect(screen.getAllByText('Role').length).toBeGreaterThan(members.length);
});

test('selects a row, then every row, and hands the keys to the bulk actions', async () => {
  const onPress = jest.fn();
  await render(
    table({
      selectable: true,
      pageSize: 2,
      bulkActions: (keys) => <Button onPress={() => onPress(keys)}>Remove</Button>,
    }),
  );
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Select Marek Nowak' }));
  expect(screen.getByText('1 selected')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Select all 3' }));
  expect(screen.getByText('3 selected')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(onPress.mock.lastCall![0].sort()).toEqual(['anna', 'julia', 'marek']);
});

test('turns pages and goes back to the first on a new search', async () => {
  const onPageChange = jest.fn();
  await render(table({ pageSize: 2, onPageChange }));
  expect(screen.getByText('Showing 1–2 of 3')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Next page' }));
  expect(screen.getByText('Showing 3–3 of 3')).toBeOnTheScreen();
  await fireEvent.changeText(screen.getByLabelText('Search'), 'a');
  expect(onPageChange).toHaveBeenLastCalledWith(1);
});

test('leaves the work to a server with manual', async () => {
  await render(table({ manual: true, totalRows: 40, query: 'nobody' }));
  expect(screen.getByText('Julia Sikora')).toBeOnTheScreen();
  expect(screen.getByText('Showing 1–3 of 40')).toBeOnTheScreen();
});

test('shows a failed load with a way to try again, and an empty table', async () => {
  const onRetry = jest.fn();
  const view = await render(table({ error: true, onRetry }));
  expect(screen.getByText("Couldn't load the data")).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  expect(onRetry).toHaveBeenCalled();

  await view.rerender(table({ rows: [] }));
  expect(screen.getByText('Nothing here yet')).toBeOnTheScreen();
});

test('presses a row', async () => {
  const onRowPress = jest.fn();
  await render(table({ onRowPress, stackBelow: 0 }));
  await fireEvent.press(screen.getByText('Julia Sikora'));
  expect(onRowPress).toHaveBeenCalledWith(members[2]);
});
