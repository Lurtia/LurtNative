import { createContext, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';

/** Tiles, or plain rows with lines between them. */
export type TableVariant = 'tiled' | 'simple';

/** How high the rows of the body are. */
export type TableDensity = 'default' | 'compact';

/** A grid of columns, or a card for each row, as on a phone. */
export type TableLayout = 'auto' | 'table' | 'cards';

/** Which column the rows are sorted by, and which way. */
export interface TableSort {
  /** The `column` of the sorted `TableHead`. */
  column: string;
  direction: 'ascending' | 'descending';
}

/** What the body shows: its rows, or what stands in for them. */
export type TableStatus = 'rows' | 'loading' | 'empty' | 'error';

/** What the table hands to `renderCheckbox`. Spread it on a `Checkbox`. */
export interface TableCheckboxProps {
  checked: boolean;
  /** "Select all" when only some rows are selected. */
  indeterminate: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
  /** The checkbox's name: `selectAllLabel` or `selectRowLabel`. */
  'aria-label': string;
}

export interface TableSelection {
  selected: ReadonlySet<string>;
  setSelected: (keys: string[]) => void;
  /** What "select all" works through. */
  selectable: readonly string[];
  renderCheckbox: ((props: TableCheckboxProps) => ReactNode) | undefined;
  selectAllLabel: string;
  selectRowLabel: (label: string) => string;
  /** Says that a body row is there, until it calls what this returns. */
  join: ((value: string) => () => void) | undefined;
}

/** What the screen reader says about a sort button. */
export interface TableSortLabels {
  /** Names the button, given the column. */
  sortBy: (column: string) => string;
  /** Its state. */
  state: Record<'none' | TableSort['direction'], string>;
}

/** A column, read from its `TableHead`. */
export interface TableColumn {
  label: ReactNode;
  /** Its words, for screen readers. */
  text: string | undefined;
  column: string | undefined;
  align: 'start' | 'end';
}

export interface TableContextValue {
  variant: TableVariant;
  density: TableDensity;
  /** A card for each row instead of columns. */
  cards: boolean;
  styles: ViewStyle[];
  columns: TableColumn[];
  sort: TableSort | null;
  setSort: (sort: TableSort | null) => void;
  selection: TableSelection;
  /** Draws the checkboxes: kept while the check column closes. */
  drawCheckbox: ((props: TableCheckboxProps) => ReactNode) | undefined;
  status: TableStatus;
  sortLabels: TableSortLabels;
  loadingLabel: string;
  selectionColumnLabel: string;
}

export const TableContext = createContext<TableContextValue | null>(null);

/**
 * The `TableContainer` around a table: what the table's body shows, for what is
 * beside the table, such as the selection bar.
 */
export const TableContainerContext = createContext<{
  status: TableStatus;
  report: (status: TableStatus) => void;
} | null>(null);

/** False in rows, or in a whole body, that are on their way out. */
export const TablePresenceContext = createContext(true);

/** Which part of the table a row is in. */
export const TableSectionContext = createContext<'header' | 'body'>('body');

/** Where a row of the body stands among the others. */
export const TableRowPlaceContext = createContext({ first: true, last: true });

/** Where a cell is drawn: its column, and its place in a card. */
export const TableCellContext = createContext<{
  index: number;
  place: 'cell' | 'title' | 'field' | 'end';
  /** The press of the row, offered by its first cell to a screen reader. */
  press?: () => void;
}>({ index: 0, place: 'cell' });
