import {
  Children,
  isValidElement,
  useContext,
  useLayoutEffect,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import { View, type ViewProps } from 'react-native';

import { AnimatedPressable } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { usePressState } from '../../forms/button/use-press-state';
import { rowButton, TablePerson } from './table-cell';
import {
  TableCellContext,
  TableContext,
  TablePresenceContext,
  TableRowPlaceContext,
  TableSectionContext,
} from './table-context';
import { SelectAll } from './table-controls';

export interface TableRowProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** The row's key in `selectedKeys`. */
  value?: string;
  /** Names the row in its checkbox: "Select Anna Kowalska". @default value */
  label?: string;
  /** What to put in the check column instead of the checkbox. */
  check?: ReactNode;
  /** Set it yourself for a selection without the table's checkboxes. */
  selected?: boolean;
  /** Fades the row, disables its checkbox and ignores `onPress`. @default false */
  disabled?: boolean;
  /** The row was pressed. A screen reader presses its first cell. */
  onPress?: () => void;
  /** `TableCell`s, or `TableHead`s in the header. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const rowHeight = {
  tiled: { default: 'min-h-17', compact: 'min-h-12' },
  simple: { default: 'min-h-12', compact: 'min-h-10' },
};

/** The box of a row of the body: its fill, its press and its selection. */
function RowFrame({
  className,
  value,
  label = value,
  check,
  selected: selectedProp,
  disabled = false,
  onPress,
  style,
  children,
  ...props
}: Omit<TableRowProps, 'children'> & { children: (check: ReactNode) => ReactNode }) {
  const { variant, density, cards, selection, drawCheckbox } = useContext(TableContext)!;
  const { first, last } = useContext(TableRowPlaceContext);
  const { pressed, handlers } = usePressState({});
  const selected = selectedProp ?? (value !== undefined && selection.selected.has(value));
  const interactive = Boolean(onPress) && !disabled;

  const present = useContext(TablePresenceContext);
  const member = present && !disabled ? value : undefined;
  const { join } = selection;
  useLayoutEffect(() => (member === undefined ? undefined : join?.(member)), [join, member]);

  const box =
    value !== undefined && drawCheckbox
      ? drawCheckbox({
          checked: selection.selected.has(value),
          indeterminate: false,
          disabled,
          onCheckedChange: (next) =>
            selection.setSelected(
              next
                ? [...selection.selected, value]
                : [...selection.selected].filter((key) => key !== value),
            ),
          'aria-label': selection.selectRowLabel(label!),
        })
      : null;
  const column = (
    <Collapse horizontal open={Boolean(selection.renderCheckbox)}>
      <View className={cn('w-14 items-center justify-center py-1', cards && 'w-5')}>
        {/* A checkbox places itself at the start: the box around it centres it. */}
        <View>{check ?? box}</View>
      </View>
    </Collapse>
  );

  return (
    <AnimatedPressable
      role="row"
      {...props}
      {...(interactive && { onPress, ...handlers })}
      // The row is only where a finger lands; what is in it is read and pressed.
      accessible={false}
      aria-selected={selected}
      className={cn(
        variant === 'tiled' ? 'rounded-xs bg-row' : !first && 'border-t border-table-line',
        variant === 'tiled' && first && 'rounded-t-lg',
        variant === 'tiled' && last && 'rounded-b-lg',
        !cards && ['flex-row items-center', rowHeight[variant][density]],
        selected && 'bg-row-selected',
        pressed && (selected ? 'bg-row-selected-hover' : 'bg-row-hover'),
        disabled && 'opacity-45',
        className,
      )}
      style={[stateTransition(['backgroundColor', 'opacity'], pressed), style]}
    >
      {children(column)}
    </AnimatedPressable>
  );
}

const cellsOf = (children: ReactNode) => Children.toArray(children).filter(isValidElement);

/** A row of cells. In a card layout, the first cell is the card's title. */
export function TableRow({ children, ...props }: TableRowProps) {
  const table = useContext(TableContext)!;
  const section = useContext(TableSectionContext);
  const { cards, columns, variant, selection, drawCheckbox, status, selectionColumnLabel } = table;
  const cells = cellsOf(children);
  const press = props.disabled ? undefined : props.onPress;

  const cell = (index: number, place: 'cell' | 'title' | 'field' | 'end') => (
    <TableCellContext
      key={cells[index]!.key ?? index}
      value={{ index, place, ...(press && index === 0 && { press }) }}
    >
      {cells[index]}
    </TableCellContext>
  );

  if (section === 'header') {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- not a View prop
    const { check, className, value: _, ...rest } = props;
    return (
      <View
        role="row"
        {...rest}
        className={cn(
          'flex-row items-center',
          variant === 'tiled' ? 'min-h-11' : 'min-h-10 rounded-lg bg-table-header',
          className,
        )}
      >
        <Collapse horizontal open={Boolean(selection.renderCheckbox)}>
          <View
            className="w-14 items-center justify-center py-1"
            {...(check !== undefined && { accessibilityLabel: selectionColumnLabel })}
          >
            <View>{check ?? <SelectAll draw={drawCheckbox} disabled={status !== 'rows'} />}</View>
          </View>
        </Collapse>
        {cells.map((_, index) => cell(index, 'cell'))}
      </View>
    );
  }

  if (!cards) {
    return (
      <RowFrame {...props}>
        {(check) => (
          <>
            {check}
            {cells.map((_, index) => cell(index, 'cell'))}
          </>
        )}
      </RowFrame>
    );
  }

  // A column with nothing to read as its name, such as the row's actions, ends
  // the card's first line.
  const ends = cells.flatMap((_, index) =>
    index > 0 && columns[index] && !present(columns[index].label) ? [index] : [],
  );
  const fields = cells.flatMap((_, index) => (index > 0 && !ends.includes(index) ? [index] : []));
  return (
    <RowFrame {...props}>
      {(check) => (
        <View className="gap-2 p-3">
          <View className="flex-row items-center gap-3">
            {check}
            {cells.length ? cell(0, 'title') : null}
            {ends.map((index) => cell(index, 'end'))}
          </View>
          {fields.length ? (
            <View className="gap-2">{fields.map((index) => cell(index, 'field'))}</View>
          ) : null}
        </View>
      )}
    </RowFrame>
  );
}

export interface TableStackedRowProps extends Omit<TableRowProps, 'check' | 'children'> {
  /** An `<Avatar size="lg" />`. */
  avatar?: ReactNode;
  /** As text, it also names the row's checkbox; otherwise give `label`. */
  name: ReactNode;
  /** The line under the name. */
  description?: ReactNode;
  /** Buttons at the end of the first line. */
  actions?: ReactNode;
  /** A second line: status, role. */
  children?: ReactNode;
}

/** A person row for narrow screens. Use it in a `TableBody` without a header. */
export function TableStackedRow({
  avatar,
  name,
  description,
  actions,
  children,
  label = typeof name === 'string' ? name : undefined,
  ...props
}: TableStackedRowProps) {
  const person = <TablePerson avatar={avatar} name={name} description={description} />;
  const press = props.disabled ? undefined : props.onPress;
  return (
    <RowFrame {...props} {...(label !== undefined && { label })}>
      {(check) => (
        <View className="w-full gap-2 p-3">
          <View className="flex-row items-center gap-3">
            {check}
            <View className="min-w-0 flex-1" {...(press && rowButton(press))}>
              {person}
            </View>
            {actions}
          </View>
          {present(children) ? (
            <View className="flex-row flex-wrap items-center gap-2">{children}</View>
          ) : null}
        </View>
      )}
    </RowFrame>
  );
}
