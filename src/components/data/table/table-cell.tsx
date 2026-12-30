import { Children, useContext, type ReactNode, type ComponentRef, type Ref } from 'react';
import { Pressable, View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { drawRuns, plainText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { Text } from '../../typography/text';
import { equalColumn } from './columns';
import { TableCellContext, TableContext } from './table-context';
import { nextSort, SortArrow } from './table-controls';

export interface TableCellProps extends ViewProps {
  className?: string;
  /** `'end'` for row actions and numbers. @default 'start' */
  align?: 'start' | 'end';
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** What makes a box of a row a button to a screen reader; a finger presses the row. */
export const rowButton = (press: () => void): ViewProps => ({
  accessible: true,
  accessibilityRole: 'button',
  accessibilityActions: [{ name: 'activate' }],
  onAccessibilityAction: (event) => {
    if (event.nativeEvent.actionName === 'activate') press();
  },
});

/** One value of a row. */
export function TableCell({ align, className, style, children, ...props }: TableCellProps) {
  const { variant, styles, columns } = useContext(TableContext)!;
  const { index, place, press } = useContext(TableCellContext);
  const head = columns[index];
  const text = plainText(children);
  const draw = (words: string, key?: string) => (
    <Text
      key={key}
      size="sm"
      weight={place === 'title' ? 'medium' : 'regular'}
      tone={place === 'title' || variant === 'simple' ? 'default' : 'muted'}
      className="shrink"
    >
      {words}
    </Text>
  );
  const mixed = Children.toArray(children).some(
    (part) => typeof part === 'string' || typeof part === 'number',
  );
  const content =
    text !== undefined ? (
      draw(text)
    ) : mixed ? (
      <View className="shrink flex-row flex-wrap items-center">{drawRuns(children, draw)}</View>
    ) : (
      children
    );
  const named = text !== undefined && head?.text ? `${head.text}: ${text}` : undefined;
  const end = (align ?? head?.align) === 'end';

  if (place === 'field') {
    return (
      <View
        role="cell"
        {...(named && { accessible: true, accessibilityLabel: named })}
        {...props}
        className={cn('flex-row items-center justify-between gap-3', className)}
        style={style}
      >
        <Text size="xs" weight="semibold" tone="muted">
          {head?.label}
        </Text>
        <View className="min-w-0 flex-1 flex-row items-center justify-end gap-2">{content}</View>
      </View>
    );
  }

  const box = cn(
    'flex-row items-center gap-3',
    place === 'cell' && 'px-4 py-2',
    place === 'title' && 'min-w-0 flex-1',
    place === 'end' && 'shrink-0',
    end && 'justify-end',
    className,
  );
  const size = [place === 'cell' ? (styles[index] ?? equalColumn) : undefined, style];
  return (
    <View
      role="cell"
      {...(named && { accessible: true, accessibilityLabel: named })}
      {...(press && rowButton(press))}
      {...props}
      className={box}
      style={size}
    >
      {content}
    </View>
  );
}

export interface TableHeadProps extends TableCellProps {
  /** Makes the header a sort button for this column. */
  column?: string;
}

/**
 * A column header. Leave one with nothing to see empty and give it an
 * `aria-label`, such as "Actions" over the row's buttons.
 */
export function TableHead({
  align = 'start',
  column,
  className,
  style,
  children,
  ...props
}: TableHeadProps) {
  const { sort, setSort, styles, sortLabels } = useContext(TableContext)!;
  const { index } = useContext(TableCellContext);
  const size = [styles[index] ?? equalColumn, style];
  const text = plainText(children);
  const direction = column !== undefined && sort?.column === column ? sort.direction : 'none';
  const label = present(children) ? (
    <Text
      size="xs"
      weight="semibold"
      tone={direction === 'none' ? 'muted' : 'default'}
      numberOfLines={1}
      className="shrink"
    >
      {children}
    </Text>
  ) : null;
  const box = cn('flex-row items-center gap-1.5 px-4', align === 'end' && 'justify-end', className);

  return column === undefined ? (
    <View role="columnheader" accessible {...props} className={box} style={size}>
      {label}
    </View>
  ) : (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={sortLabels.sortBy(text ?? column)}
      accessibilityValue={{ text: sortLabels.state[direction] }}
      {...props}
      onPress={() => setSort(nextSort(sort, column))}
      className={cn('min-h-11 rounded-md active:bg-row-hover', box)}
      style={size}
    >
      {label}
      <SortArrow direction={direction} />
    </Pressable>
  );
}

export interface TablePersonProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** An `<Avatar size="lg" />`. */
  avatar?: ReactNode;
  /** Cut off with an ellipsis where it does not fit. */
  name: ReactNode;
  /** The second line: an email, a handle. */
  description?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The content of a person cell: avatar, name and a second line. */
export function TablePerson({ avatar, name, description, className, ...props }: TablePersonProps) {
  return (
    <View {...props} className={cn('min-w-0 shrink flex-row items-center gap-3', className)}>
      {avatar}
      <View className="min-w-0 shrink gap-0.5">
        <Text size="sm" weight="semibold" numberOfLines={1}>
          {name}
        </Text>
        {present(description) ? (
          <Text size="xs" tone="muted" numberOfLines={1}>
            {description}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
