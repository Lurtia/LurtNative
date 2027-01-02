import type { FilterField, FilterOption, FilterValues } from '../filter-bar/filter-bar';
import type { TableSort } from '../table/table-context';

/** What a column is sorted, searched and filtered by. */
export type DataTableValue = string | number | boolean | Date | null | undefined;

/** The part of a column that the rows are worked through by. */
export interface DataTableModelColumn<Row> {
  id: string;
  header: string;
  value?: (row: Row) => DataTableValue;
  sortable?: boolean;
  searchable?: boolean;
  filter?: boolean | readonly FilterOption[];
}

const textOf = (value: DataTableValue) =>
  value === null || value === undefined
    ? ''
    : value instanceof Date
      ? value.toISOString()
      : String(value);

const blank = (value: DataTableValue) =>
  value === null ||
  value === undefined ||
  value === '' ||
  (typeof value === 'number' && Number.isNaN(value)) ||
  (value instanceof Date && Number.isNaN(value.getTime()));

function compare(a: DataTableValue, b: DataTableValue) {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return textOf(a).localeCompare(textOf(b), undefined, { numeric: true, sensitivity: 'base' });
}

/** Rows without a value stay at the end, whichever way the column is sorted. */
export function sortRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableModelColumn<Row>[],
  sort: TableSort | null,
): readonly Row[] {
  const value = columns.find((column) => column.id === sort?.column)?.value;
  if (!sort || !value) return rows;
  const sign = sort.direction === 'ascending' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const first = value(a);
    const second = value(b);
    if (blank(first) || blank(second)) return Number(blank(first)) - Number(blank(second));
    return sign * compare(first, second);
  });
}

/** Rows that hold the query in a searchable column and pass every filter. */
export function filterRows<Row>(
  rows: readonly Row[],
  columns: readonly DataTableModelColumn<Row>[],
  query: string,
  filters: FilterValues,
): readonly Row[] {
  const needle = query.trim().toLocaleLowerCase();
  const searched = columns.filter((column) => column.value && column.searchable !== false);
  const set = columns.flatMap((column) => {
    const chosen = filters[column.id];
    return column.filter && column.value && chosen?.length
      ? [{ value: column.value, chosen: new Set(chosen) }]
      : [];
  });
  if (!needle && set.length === 0) return rows;
  return rows.filter(
    (row) =>
      set.every(({ value, chosen }) => chosen.has(textOf(value(row)))) &&
      (!needle ||
        searched.some((column) => textOf(column.value!(row)).toLocaleLowerCase().includes(needle))),
  );
}

/** The filter chips: the options given, or every value there is with its count. */
export function filterFields<Row>(
  rows: readonly Row[],
  columns: readonly DataTableModelColumn<Row>[],
  counted: boolean,
): FilterField[] {
  return columns.flatMap((column) => {
    if (!column.filter || !column.value) return [];
    if (column.filter !== true) {
      return [{ id: column.id, label: column.header, options: column.filter }];
    }
    const counts = new Map<string, number>();
    for (const row of rows) {
      const text = textOf(column.value(row));
      if (text) counts.set(text, (counts.get(text) ?? 0) + 1);
    }
    const options = [...counts]
      .sort(([a], [b]) => compare(a, b))
      .map(([value, count]) => ({ value, label: value, ...(counted ? { count } : {}) }));
    return [{ id: column.id, label: column.header, options }];
  });
}
