import Inbox from 'lucide-react-native/icons/inbox';
import { useState, type ReactNode } from 'react';
import { useWindowDimensions, View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { Skeleton } from '../../feedback/skeleton';
import { Button } from '../../forms/button';
import { Checkbox } from '../../forms/checkbox';
import { SearchInput } from '../../forms/search-input';
import { Pagination } from '../../navigation/pagination';
import { FilterBar, type FilterOption, type FilterValues } from '../filter-bar';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSelectionBar,
  TableToolbar,
  type TableCheckboxProps,
  type TableDensity,
  type TableSort,
  type TableVariant,
} from '../table';
import { filterFields, filterRows, sortRows, type DataTableValue } from './data-table-model';

/** One column of a `DataTable`. */
export interface DataTableColumn<Row> {
  /** The column's key in `sort` and `filters`. */
  id: string;
  /** The header. It also names the column in the sort bar, the filters and cards. */
  header: string;
  /** What the column is sorted, searched and filtered by, and shown as without `cell`. */
  value?: (row: Row) => DataTableValue;
  /** What a cell holds. @default the value as text */
  cell?: (row: Row) => ReactNode;
  /** What a card holds instead, on a narrow screen. @default `cell` */
  stackedCell?: (row: Row) => ReactNode;
  /** The column sorts the rows. Needs `value`. @default false */
  sortable?: boolean;
  /** The search looks through it. Needs `value`. @default true */
  searchable?: boolean;
  /**
   * Adds a filter chip: with these options, or with `true`, every value the rows
   * hold and how many rows hold it. An option's `value` is compared with `value` as text.
   */
  filter?: boolean | readonly FilterOption[];
  /** `'end'` for numbers. @default 'start' */
  align?: 'start' | 'end';
  /** A CSS grid track, as in `Table`'s `columns`. @default 'minmax(0,1fr)' */
  width?: string;
}

/** The words of a `DataTable`, for translation. */
export interface DataTableLabels {
  search: string;
  sortBy: (column: string) => string;
  unsorted: string;
  ascending: string;
  descending: string;
  actions: string;
  selectAll: string;
  selectRow: (label: string) => string;
  selected: (count: number) => string;
  selectAllMatching: (count: number) => string;
  clearSelection: string;
  emptyTitle: string;
  emptyDescription: string;
  noMatchesTitle: string;
  noMatchesDescription: string;
  clearSearch: string;
  errorTitle: string;
  errorDescription: string;
  retry: string;
  loading: string;
  showing: (from: number, to: number, total: number) => string;
}

const words: DataTableLabels = {
  search: 'Search',
  sortBy: (column) => `Sort by ${column}`,
  unsorted: 'Not sorted',
  ascending: 'ascending',
  descending: 'descending',
  actions: 'Actions',
  selectAll: 'Select all rows',
  selectRow: (label) => `Select ${label}`,
  selected: (count) => `${count} selected`,
  selectAllMatching: (count) => `Select all ${count}`,
  clearSelection: 'Clear',
  emptyTitle: 'Nothing here yet',
  emptyDescription: 'Rows appear here once there are some.',
  noMatchesTitle: 'No matches',
  noMatchesDescription: 'Try a different search or filter.',
  clearSearch: 'Clear search and filters',
  errorTitle: "Couldn't load the data",
  errorDescription: 'Check your connection and try again.',
  retry: 'Try again',
  loading: 'Loading',
  showing: (from, to, total) => `Showing ${from}–${to} of ${total}`,
};

export interface DataTableProps<Row> extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Names the table for screen readers. */
  'aria-label': string;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  /** A key that stays with its row: it is animated and selected by it. */
  getRowKey: (row: Row) => string;
  /** Names a row in its checkbox. @default the first column's value, or the key */
  getRowLabel?: (row: Row) => string;
  /** The heading over the table. */
  title?: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** Buttons beside the search, such as "Invite". */
  actions?: ReactNode;
  /** The buttons at the end of a row. */
  rowActions?: (row: Row) => ReactNode;
  /** Makes rows pressable. A screen reader presses the first cell. */
  onRowPress?: (row: Row) => void;
  /** @default 'tiled' */
  variant?: TableVariant;
  /** @default 'default' */
  density?: TableDensity;
  /** Shows the search field. @default true where a column has a `value` */
  searchable?: boolean;
  query?: string;
  /** @default '' */
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  filters?: FilterValues;
  /** @default {} */
  defaultFilters?: FilterValues;
  onFiltersChange?: (filters: FilterValues) => void;
  sort?: TableSort | null;
  /** @default null */
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort | null) => void;
  /** Rows on a page. 0 shows them all. @default 10 */
  pageSize?: number;
  page?: number;
  /** @default 1 */
  defaultPage?: number;
  /** A page was picked, or a new search, filter or sort went back to the first. */
  onPageChange?: (page: number) => void;
  /** Adds the checkboxes and the selection bar. @default false */
  selectable?: boolean;
  selectedKeys?: string[];
  /** @default [] */
  defaultSelectedKeys?: string[];
  onSelectedKeysChange?: (keys: string[]) => void;
  /** The buttons of the selection bar. `clear` drops the selection. */
  bulkActions?: (keys: string[], clear: () => void) => ReactNode;
  /**
   * The server searches, filters, sorts and pages: `rows` is the page as it is
   * to be shown, and `totalRows` says how many there are in all.
   * @default false
   */
  manual?: boolean;
  /** How many rows match on the server. Only with `manual`. */
  totalRows?: number;
  /** Shows placeholder rows. @default false */
  loading?: boolean;
  /** Shows that the load failed, in place of the rows. `true` for the built-in words. */
  error?: boolean | ReactNode;
  /** Adds "Try again" under the error. */
  onRetry?: () => void;
  /** Shown when there are no rows and nothing is searched for, usually a `TableEmpty`. */
  empty?: ReactNode;
  /** The width under which rows are cards. 0 never stacks. @default 640 */
  stackBelow?: number;
  labels?: Partial<DataTableLabels>;
}

const drawCheckbox = (props: TableCheckboxProps) => <Checkbox size="md" {...props} />;
const skeletonWidths = ['w-4/5', 'w-3/5', 'w-2/5', 'w-3/4'];

/**
 * A table of data with search, filters, sorting, pages and selection, built from
 * `Table`, `FilterBar` and `Pagination`. It works through `rows` itself; with
 * `manual` the server does. Where it is narrow, as on a phone, each row becomes a
 * card and the headers become a row of sort buttons.
 */
export function DataTable<Row>({
  'aria-label': name,
  columns,
  rows,
  getRowKey,
  getRowLabel,
  title,
  description,
  actions,
  rowActions,
  onRowPress,
  variant = 'tiled',
  density = 'default',
  searchable: searchableProp,
  query: queryProp,
  defaultQuery = '',
  onQueryChange,
  filters: filtersProp,
  defaultFilters,
  onFiltersChange,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  pageSize = 10,
  page: pageProp,
  defaultPage = 1,
  onPageChange,
  selectable = false,
  selectedKeys,
  defaultSelectedKeys,
  onSelectedKeysChange,
  bulkActions,
  manual = false,
  totalRows,
  loading = false,
  error = false,
  onRetry,
  empty,
  stackBelow = 640,
  labels: ownLabels,
  className,
  onLayout,
  ...props
}: DataTableProps<Row>) {
  const labels = { ...words, ...ownLabels };
  const [query, setQuery] = useControllableState(queryProp, defaultQuery, onQueryChange);
  const [filters, setFilters] = useControllableState<FilterValues>(
    filtersProp,
    defaultFilters ?? {},
    onFiltersChange,
  );
  const [sort, setSort] = useControllableState<TableSort | null>(
    sortProp,
    defaultSort,
    onSortChange,
  );
  const [page, setPage] = useControllableState(pageProp, defaultPage, onPageChange);
  const [selected, setSelected] = useControllableState<string[]>(
    selectedKeys,
    defaultSelectedKeys ?? [],
    onSelectedKeysChange,
  );
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number>();
  const narrow = (measured ?? window.width - 32) < stackBelow;

  const matching = manual ? rows : filterRows(rows, columns, query, filters);
  const sorted = manual ? rows : sortRows(matching, columns, sort);
  const total = manual ? (totalRows ?? rows.length) : sorted.length;
  const size = pageSize > 0 ? pageSize : Math.max(total, 1);
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * size;
  const shown = manual ? rows : sorted.slice(start, start + size);
  const failed = Boolean(error);
  // By all there is, not by what a search leaves: the footer keeps its height.
  const paged = pageSize > 0 && (manual ? total : rows.length) > pageSize;
  const narrowed = Boolean(query.trim()) || Object.values(filters).some((set) => set.length > 0);

  const restart = () => {
    if (current !== 1) setPage(1);
  };
  const changeQuery = (next: string) => {
    setQuery(next);
    restart();
  };
  const changeFilters = (next: FilterValues) => {
    setFilters(next);
    restart();
  };
  const changeSort = (next: TableSort | null) => {
    setSort(next);
    restart();
  };
  const clear = () => {
    setQuery('');
    setFilters({});
    restart();
  };

  const searchable = searchableProp ?? columns.some((column) => column.value);
  const fields = filterFields(rows, columns, !manual);
  const textOf = (row: Row, column: DataTableColumn<Row>) => {
    const value = column.value?.(row);
    return value instanceof Date ? value.toLocaleDateString() : String(value ?? '');
  };
  const content = (row: Row, column: DataTableColumn<Row>) => {
    const draw = (narrow && column.stackedCell) || column.cell;
    return draw ? draw(row) : textOf(row, column);
  };
  const labelOf = (row: Row) =>
    getRowLabel?.(row) || (columns[0] ? textOf(row, columns[0]) : '') || getRowKey(row);

  const tracks = [
    ...columns.map((column) => column.width ?? 'minmax(0,1fr)'),
    ...(rowActions ? ['96px'] : []),
  ].join(' ');

  const body = shown.map((row) => {
    const key = getRowKey(row);
    return (
      <TableRow
        key={key}
        value={key}
        label={labelOf(row)}
        {...(onRowPress && { onPress: () => onRowPress(row) })}
      >
        {columns.map((column) => (
          <TableCell key={column.id} align={column.align ?? 'start'}>
            {content(row, column)}
          </TableCell>
        ))}
        {rowActions ? <TableCell align="end">{rowActions(row)}</TableCell> : null}
      </TableRow>
    );
  });

  const check = selectable ? <Skeleton className="size-5 rounded-xs" /> : undefined;
  const skeleton = Array.from({ length: Math.min(size, 5) }, (_, index) => (
    <TableRow key={index} {...(check && { check })}>
      {columns.map((column, at) => (
        <TableCell key={column.id} align={column.align ?? 'start'}>
          <Skeleton className={skeletonWidths[(index + at) % skeletonWidths.length]!} />
        </TableCell>
      ))}
      {rowActions ? (
        <TableCell key="actions" align="end">
          <Skeleton className="w-6" />
        </TableCell>
      ) : null}
    </TableRow>
  ));

  const nothing = narrowed ? (
    <TableEmpty
      title={labels.noMatchesTitle}
      description={labels.noMatchesDescription}
      action={
        <Button size="md" variant="secondary" onPress={clear}>
          {labels.clearSearch}
        </Button>
      }
    />
  ) : (
    (empty ?? (
      <TableEmpty
        icon={<Inbox />}
        title={labels.emptyTitle}
        description={labels.emptyDescription}
      />
    ))
  );
  const failure =
    error === true ? (
      <TableEmpty
        tone="danger"
        title={labels.errorTitle}
        description={labels.errorDescription}
        action={
          onRetry ? (
            <Button size="md" variant="secondary" onPress={onRetry}>
              {labels.retry}
            </Button>
          ) : undefined
        }
      />
    ) : (
      error
    );

  const search = searchable ? (
    <View className={narrow ? 'w-full' : 'w-72'}>
      <SearchInput
        size="md"
        variant="filled"
        aria-label={labels.search}
        placeholder={labels.search}
        value={query}
        onValueChange={changeQuery}
      />
    </View>
  ) : null;

  return (
    <View
      {...props}
      className={cn('w-full min-w-0', className)}
      onLayout={(event) => {
        onLayout?.(event);
        const { width } = event.nativeEvent.layout;
        if (width) setMeasured(width);
      }}
    >
      <TableContainer>
        {present(title) ? (
          <TableToolbar title={title} description={description}>
            {search}
            {actions}
          </TableToolbar>
        ) : search || present(actions) ? (
          <View className="flex-row flex-wrap items-center justify-end gap-3 pb-3">
            {search}
            {actions}
          </View>
        ) : null}
        {fields.length > 0 ? (
          <View className="pb-3">
            <FilterBar fields={fields} value={filters} onValueChange={changeFilters} />
          </View>
        ) : null}
        {selectable ? (
          <TableSelectionBar count={selected.length} formatCount={labels.selected}>
            {!manual && selected.length < total ? (
              <Button
                variant="ghost"
                size="md"
                onPress={() => setSelected([...new Set([...selected, ...sorted.map(getRowKey)])])}
              >
                {labels.selectAllMatching(total)}
              </Button>
            ) : null}
            <Button variant="ghost" size="md" onPress={() => setSelected([])}>
              {labels.clearSelection}
            </Button>
            {bulkActions?.(selected, () => setSelected([]))}
          </TableSelectionBar>
        ) : null}
        <Table
          aria-label={name}
          variant={variant}
          density={density}
          layout={narrow ? 'cards' : 'table'}
          columns={tracks}
          sort={sort}
          onSortChange={changeSort}
          loadingLabel={labels.loading}
          selectAllLabel={labels.selectAll}
          selectRowLabel={labels.selectRow}
          sortByLabel={labels.sortBy}
          sortStateLabels={{
            none: labels.unsorted,
            ascending: labels.ascending,
            descending: labels.descending,
          }}
          {...(selectable && {
            renderCheckbox: drawCheckbox,
            selectedKeys: selected,
            onSelectedKeysChange: setSelected,
          })}
        >
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={column.id}
                  align={column.align ?? 'start'}
                  {...(column.sortable && column.value && { column: column.id })}
                >
                  {column.header}
                </TableHead>
              ))}
              {rowActions ? <TableHead aria-label={labels.actions} /> : null}
            </TableRow>
          </TableHeader>
          <TableBody
            loading={loading}
            skeleton={skeleton}
            error={failed ? failure : undefined}
            empty={nothing}
          >
            {body}
          </TableBody>
        </Table>
        <TableFooter
          summary={
            loading || failed || total === 0
              ? ''
              : labels.showing(start + 1, Math.min(start + shown.length, total), total)
          }
        >
          {paged ? (
            <Pagination
              count={pages}
              page={current}
              onPageChange={setPage}
              disabled={loading || failed}
            />
          ) : null}
        </TableFooter>
      </TableContainer>
    </View>
  );
}
