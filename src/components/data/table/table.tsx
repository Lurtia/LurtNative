import {
  Children,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { ScrollView, useWindowDimensions, View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { layout as glide } from '../../../lib/motion';
import { plainText } from '../../../lib/plain-text';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePresenceList } from '../../../lib/use-presence-list';
import { Button } from '../../forms/button';
import { columnStyles } from './columns';
import { TableHead, type TableHeadProps } from './table-cell';
import { nextSort, SelectAll, SortArrow } from './table-controls';
import {
  TableContainerContext,
  TableContext,
  TablePresenceContext,
  TableRowPlaceContext,
  TableSectionContext,
  type TableCheckboxProps,
  type TableColumn,
  type TableDensity,
  type TableLayout,
  type TableSort,
  type TableSortLabels,
  type TableStatus,
  type TableVariant,
} from './table-context';
import { TableRow, type TableRowProps } from './table-row';

export interface TableSelectionProps {
  /**
   * Draws a checkbox. Passing it adds the check column, with "select all" in the
   * header. Rows join in by having a `value`.
   */
  renderCheckbox?: (props: TableCheckboxProps) => ReactNode;
  /** The selected rows, by their `value`. */
  selectedKeys?: string[];
  /** The rows selected at first, when `selectedKeys` is not given. @default [] */
  defaultSelectedKeys?: string[];
  /**
   * The `value` of every row "select all" works through. Leave out the disabled
   * ones. Without it, "select all" works through the rows of the `TableBody`
   * that are shown.
   */
  allKeys?: readonly string[];
  /** A checkbox changed. Keys of rows that are not shown are kept. */
  onSelectedKeysChange?: (keys: string[]) => void;
  /** Names the "select all" checkbox. @default 'Select all rows' */
  selectAllLabel?: string;
  /** Names a row's checkbox, given the row's `label`. @default "Select Anna Kowalska" */
  selectRowLabel?: (label: string) => string;
}

export interface TableProps extends ViewProps, TableSelectionProps {
  className?: string;
  /** Rows are tiles, or plain with lines between them. @default 'tiles' */
  variant?: TableVariant;
  /** How high the rows are at least. `'compact'` is for long lists. @default 'default' */
  density?: TableDensity;
  /**
   * `'cards'` shows each row as a card with its column names, `'table'` keeps the
   * columns. `'auto'` shows cards while the table is narrower than 640.
   * @default 'auto'
   */
  layout?: TableLayout;
  /**
   * The column widths, as CSS `grid-template-columns`: `'300px 160px 1fr'`.
   * Equal columns without it.
   */
  columns?: string;
  /** The sorted column, for `<TableHead column>`. Sorting the rows is up to you. */
  sort?: TableSort | null;
  /** The column sorted at first, when `sort` is not given. @default null */
  defaultSort?: TableSort | null;
  /** A sort header was pressed. `null` means the rows are back in their own order. */
  onSortChange?: (sort: TableSort | null) => void;
  /** Said by screen readers when the body starts loading. @default 'Loading' */
  loadingLabel?: string;
  /** Names the check column while `check` stands in its header. @default 'Selection' */
  selectionColumnLabel?: string;
  /** Names a sort button, given its column. @default "Sort by Name" */
  sortByLabel?: (column: string) => string;
  /** How a sort button says its state. @default 'Not sorted', 'ascending', 'descending' */
  sortStateLabels?: Partial<TableSortLabels['state']>;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** Narrower than this, a table is shown as cards. */
const cardsBelow = 640;
/** The least a column gets, on average: enough for a word or a badge. */
const columnFloor = 128;
const checkWidth = 56;

type Element<Props> = ReactElement<Props & { children?: ReactNode }>;

const elementsOf = <Props,>(children: ReactNode, type: unknown) =>
  Children.toArray(children).filter(
    (child): child is Element<Props> => isValidElement(child) && child.type === type,
  );

export interface TableBodyProps extends ViewProps {
  className?: string;
  /** Shows `skeleton` in place of the rows. */
  loading?: boolean;
  /** Placeholder rows: `TableRow`s holding your skeletons. */
  skeleton?: ReactNode;
  /** Shown when there are no rows, usually a `TableEmpty`. */
  empty?: ReactNode;
  /** Shown instead of the rows, usually a `TableEmpty tone="danger"`. */
  error?: ReactNode;
  /** `TableRow`s or `TableStackedRow`s. Give each a `key`: they animate. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

function statusOf({ loading, error, children }: TableBodyProps): TableStatus {
  if (loading) return 'loading';
  if (error) return 'error';
  return Children.toArray(children).length === 0 ? 'empty' : 'rows';
}

/**
 * A table of rows and columns, or of cards where there is no room for columns.
 * Name it with `aria-label`.
 */
export function Table({
  variant = 'tiles',
  density = 'default',
  layout = 'auto',
  columns,
  sort: sortProp,
  defaultSort = null,
  onSortChange,
  renderCheckbox,
  selectedKeys,
  defaultSelectedKeys,
  allKeys,
  onSelectedKeysChange,
  selectAllLabel = 'Select all rows',
  selectRowLabel = (label) => `Select ${label}`,
  loadingLabel = 'Loading',
  selectionColumnLabel = 'Selection',
  sortByLabel = (column) => `Sort by ${column}`,
  sortStateLabels,
  className,
  children,
  onLayout,
  ...props
}: TableProps) {
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number>();
  const width = measured ?? window.width - 32;
  const cards = layout === 'auto' ? width < cardsBelow : layout === 'cards';

  const [sort, setSort] = useControllableState<TableSort | null>(
    sortProp,
    defaultSort,
    onSortChange,
  );
  const [selected, setSelected] = useControllableState<string[]>(
    selectedKeys,
    defaultSelectedKeys ?? [],
    onSelectedKeysChange,
  );
  // Kept while the check column closes, drawn as it last was.
  const [kept, setKept] = useState(() => renderCheckbox);
  if (renderCheckbox && kept !== renderCheckbox) setKept(() => renderCheckbox);

  // Body rows say that they are there, so that "select all" also finds those a
  // component of the caller's draws. Until the first has, the rows are read.
  const [joined, setJoined] = useState<{ value: string }[]>();
  const join = useCallback((value: string) => {
    const member = { value };
    setJoined((now = []) => [...now, member]);
    return () => setJoined((now = []) => now.filter((other) => other !== member));
  }, []);

  const header = elementsOf<object>(children, TableHeader)[0];
  const heads = elementsOf<TableRowProps>(header?.props.children, TableRow)[0];
  const described: TableColumn[] = elementsOf<TableHeadProps>(heads?.props.children, TableHead).map(
    ({ props: head }) => ({
      label: head.children,
      text: head['aria-label'] ?? plainText(head.children),
      column: head.column,
      align: head.align ?? 'start',
    }),
  );

  const body = elementsOf<TableBodyProps>(children, TableBody)[0];
  const status = body ? statusOf(body.props) : 'rows';
  const rows = Children.toArray(body?.props.children).filter((row): row is Element<TableRowProps> =>
    isValidElement(row),
  );

  const selection = {
    selected: new Set(selected),
    setSelected,
    selectable:
      allKeys ??
      (joined
        ? [...new Set(joined.map((member) => member.value))]
        : rows.flatMap(({ props: row }) =>
            row.value === undefined || row.disabled ? [] : [row.value],
          )),
    renderCheckbox,
    selectAllLabel,
    selectRowLabel,
    join: renderCheckbox && !allKeys ? join : undefined,
  };

  const report = useContext(TableContainerContext)?.report;
  useLayoutEffect(() => {
    report?.(status);
    return () => report?.('rows');
  }, [report, status]);

  const cells = Math.max(described.length, 1);
  const least = cells * columnFloor + (renderCheckbox ? checkWidth : 0);
  const scrolls = !cards && cells > 1 && measured !== undefined && least > measured;

  // Back at the start once everything fits.
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    if (!scrolls) scroller.current?.scrollTo({ x: 0, animated: false });
  }, [scrolls]);

  return (
    <TableContext
      value={{
        variant,
        density,
        cards,
        styles: columnStyles(columns),
        columns: described,
        sort,
        setSort,
        selection,
        drawCheckbox: renderCheckbox ?? kept,
        status,
        sortLabels: {
          sortBy: sortByLabel,
          state: {
            none: 'Not sorted',
            ascending: 'ascending',
            descending: 'descending',
            ...sortStateLabels,
          },
        },
        loadingLabel,
        selectionColumnLabel,
      }}
    >
      <View
        role="table"
        aria-busy={status === 'loading'}
        {...props}
        className={cn('w-full min-w-0', className)}
        onLayout={(event) => {
          onLayout?.(event);
          setMeasured(event.nativeEvent.layout.width);
        }}
      >
        {/* Always there, so that the cells stay as the table gets narrower or wider. */}
        <ScrollView
          ref={scroller}
          horizontal
          bounces={false}
          scrollEnabled={scrolls}
          showsHorizontalScrollIndicator={scrolls}
          keyboardShouldPersistTaps="handled"
          // It is as high as its rows; a ScrollView would take what it can.
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ width: scrolls ? least : '100%' }}
        >
          <View className="min-w-0 flex-1">{children}</View>
        </ScrollView>
      </View>
    </TableContext>
  );
}

const useTable = () => useContext(TableContext)!;

/** Holds one `TableRow` of `TableHead`s. Folds away while the body shows an error. */
export function TableHeader({
  children,
  ...props
}: ViewProps & { className?: string; ref?: Ref<ComponentRef<typeof View>> }) {
  const { status, cards } = useTable();
  return (
    <Collapse open={status !== 'error'}>
      <View {...props}>
        <TableSectionContext value="header">{cards ? <SortBar /> : children}</TableSectionContext>
      </View>
    </Collapse>
  );
}

/** Cards have no header row: what it could do is offered above them. */
function SortBar() {
  const { columns, sort, setSort, selection, drawCheckbox, status, sortLabels } = useTable();
  const sortable = columns.filter((column) => column.column !== undefined);
  if (!sortable.length && !selection.renderCheckbox) return null;
  return (
    <View className="flex-row items-center gap-2 pb-2">
      {selection.renderCheckbox ? (
        <View className="ps-3">
          <SelectAll draw={drawCheckbox} disabled={status !== 'rows'} />
        </View>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="items-center gap-2 p-1"
      >
        {sortable.map((column) => {
          const direction = sort?.column === column.column ? sort!.direction : 'none';
          return (
            <Button
              key={column.column}
              size="md"
              variant={direction === 'none' ? 'ghost' : 'secondary'}
              accessibilityLabel={sortLabels.sortBy(column.text ?? column.column!)}
              accessibilityValue={{ text: sortLabels.state[direction] }}
              trailingIcon={<SortArrow direction={direction} />}
              onPress={() => setSort(nextSort(sort, column.column!))}
            >
              {column.text ?? column.column!}
            </Button>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** True for a moment after the rows changed their order and nothing else. */
function useReordered(keys: string) {
  const [state, setState] = useState({ keys, reordered: false, round: 0 });
  if (state.keys !== keys) {
    const sorted = (all: string) => all.split('\n').sort().join('\n');
    const reordered = sorted(state.keys) === sorted(keys);
    setState({ keys, reordered, round: state.round + 1 });
  }
  useEffect(() => {
    if (!state.reordered) return;
    const timer = setTimeout(() => setState((now) => ({ ...now, reordered: false })), 500);
    return () => clearTimeout(timer);
  }, [state.reordered, state.round]);
  return state.reordered;
}

function Rows({ children }: { children: ReactNode }) {
  const { variant } = useTable();
  const here = useContext(TablePresenceContext);
  const rows = useMemo(() => Children.toArray(children).filter(isValidElement), [children]);
  const { entries, exited, entered } = usePresenceList(rows, (row) => row.key!);
  const shown = entries.filter((entry) => entry.present);
  const reordered = useReordered(shown.map((entry) => entry.key).join('\n'));

  return (
    <View>
      {entries.map((entry) => {
        const first = entry.key === shown[0]?.key;
        return (
          // Around the Collapse, which keeps what it showed as it closes.
          <TablePresenceContext key={entry.key} value={here && entry.present}>
            <Collapse
              open={entry.present}
              appear={entry.fresh}
              // Only for a change of order: left on, rows would trail behind a
              // neighbour that animates its own height.
              {...(reordered && { layout: glide('base') })}
              onOpened={() => entered(entry.key)}
              onClosed={() => exited(entry.key)}
            >
              <View className={variant === 'tiles' ? 'pb-0.5' : undefined}>
                <TableRowPlaceContext value={{ first, last: entry.key === shown.at(-1)?.key }}>
                  {entry.item}
                </TableRowPlaceContext>
              </View>
            </Collapse>
          </TablePresenceContext>
        );
      })}
    </View>
  );
}

/** What replaced the rows is said aloud: its title and description. */
function messageOf(node: ReactNode) {
  if (!isValidElement<{ title?: ReactNode; description?: ReactNode }>(node)) return undefined;
  const parts = [node.props.title, node.props.description].map(plainText).filter(Boolean);
  return parts.length ? parts.join('. ') : undefined;
}

export function TableBody(props: TableBodyProps) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- `statusOf` reads `loading`
  const { loading, skeleton, empty, error, children, ...rest } = props;
  const { loadingLabel } = useTable();
  const status = statusOf(props);
  useAnnouncement(
    status !== 'rows',
    status === 'loading' ? loadingLabel : messageOf(status === 'error' ? error : empty),
  );

  const content =
    status === 'rows'
      ? children
      : status === 'loading'
        ? skeleton
        : status === 'error'
          ? error
          : empty;
  // One layer for each state: the one that leaves closes while the next opens.
  const layers = useMemo(() => [{ status, content }], [status, content]);
  const { entries, exited, entered } = usePresenceList(layers, (layer) => layer.status);

  return (
    <View role="rowgroup" {...rest}>
      {entries.map((entry) => (
        <TablePresenceContext key={entry.key} value={entry.present}>
          <Collapse
            open={entry.present}
            appear={entry.fresh}
            onOpened={() => entered(entry.key)}
            onClosed={() => exited(entry.key)}
          >
            {entry.item.status === 'rows' || entry.item.status === 'loading' ? (
              <Rows>{entry.item.content}</Rows>
            ) : (
              <View>{entry.item.content}</View>
            )}
          </Collapse>
        </TablePresenceContext>
      ))}
    </View>
  );
}
