import Search from 'lucide-react-native/icons/search';
import TriangleAlert from 'lucide-react-native/icons/triangle-exclamation-point';
import { useContext, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { renderIcon } from '../../../lib/icon';
import { fade } from '../../../lib/motion';
import { plainText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useColor } from '../../../theme/use-theme';
import { Heading, Text } from '../../typography/text';
import { TableContainerContext, type TableStatus } from './table-context';

type BoxProps = ViewProps & { className?: string; ref?: Ref<ComponentRef<typeof View>> };

/** The card around a table of tiles and its toolbar, selection bar and footer. */
export function TableContainer({ className, ...props }: BoxProps) {
  const [status, report] = useState<TableStatus>('rows');
  return (
    <TableContainerContext value={{ status, report }}>
      <View
        {...props}
        className={cn('w-full rounded-xl bg-surface-raised p-surface shadow-soft-4', className)}
      />
    </TableContainerContext>
  );
}

export interface TableToolbarProps extends BoxProps {
  /** The heading over the table. */
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
}

/** The title, with search and actions as children. They wrap under it when narrow. */
export function TableToolbar({
  title,
  description,
  className,
  children,
  ...props
}: TableToolbarProps) {
  return (
    <View
      {...props}
      className={cn('flex-row flex-wrap items-center gap-3 px-1 pt-1 pb-3', className)}
    >
      <View className="min-w-48 flex-1 gap-1">
        <Heading level="h4">{title}</Heading>
        {present(description) ? (
          <Text size="sm" tone="muted">
            {description}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export interface TableFooterProps extends BoxProps {
  /** "Showing 4 of 24 members". Screen readers hear it when it changes. */
  summary?: ReactNode;
}

const swap = fade('quick', 'fast');

/** Holds a summary and, as children, the pagination. */
export function TableFooter({ summary, className, children, ...props }: TableFooterProps) {
  const text = plainText(summary);
  useAnnouncement(true, text);
  return (
    <View
      {...props}
      className={cn('flex-row flex-wrap items-center justify-center gap-1 pt-3', className)}
    >
      {summary === undefined ? null : (
        <View className="min-w-32 flex-1 ps-3">
          {/* A new text fades in over the old one. */}
          <AnimatedView key={text ?? 'summary'} entering={swap.entering} exiting={swap.exiting}>
            {text === undefined ? (
              summary
            ) : (
              <Text size="sm" tone="muted">
                {text}
              </Text>
            )}
          </AnimatedView>
        </View>
      )}
      {children}
    </View>
  );
}

export interface TableSelectionBarProps extends BoxProps {
  /**
   * How many rows are selected. The bar opens above zero; at zero it closes. In a
   * `TableContainer` it also stays closed while the table loads or shows an
   * error, as the rows it would act on are not there.
   */
  count: number;
  /** The bar's text, also said by screen readers. @default "1 selected on this page" */
  formatCount?: (count: number) => string;
}

const format = (count: number) => `${count} selected on this page`;

/** Bulk actions for the selected rows, as children. */
export function TableSelectionBar({
  count,
  formatCount = format,
  className,
  children,
  ...props
}: TableSelectionBarProps) {
  // While it closes, the bar keeps the last number rather than showing zero.
  const [shown, setShown] = useState(count);
  if (count > 0 && count !== shown) setShown(count);
  const status = useContext(TableContainerContext)?.status;
  const open = count > 0 && status !== 'loading' && status !== 'error';
  useAnnouncement(open, formatCount(count));

  return (
    <Collapse open={open}>
      <View className="pb-0.5">
        <View
          {...props}
          className={cn(
            // 24px is a pill at one line, and stays clear of the text when it wraps.
            'min-h-12 flex-row flex-wrap items-center gap-2 rounded-lg bg-row-selected py-2 ps-4 pe-2',
            className,
          )}
        >
          <View className="min-w-32 flex-1">
            {/* One number fades into the next. */}
            <AnimatedView key={shown} entering={swap.entering} exiting={swap.exiting}>
              <Text size="sm" weight="semibold">
                {formatCount(shown)}
              </Text>
            </AnimatedView>
          </View>
          {children}
        </View>
      </View>
    </Collapse>
  );
}

export interface TableEmptyProps extends BoxProps {
  /** `'danger'` for a load that failed. @default 'neutral' */
  tone?: 'neutral' | 'danger';
  /** A magnifier, or a warning triangle for `'danger'`. */
  icon?: ReactNode;
  /** What happened. Screen readers hear it, with `description`, when it appears. */
  title: ReactNode;
  /** What to do about it. */
  description?: ReactNode;
  /** A button: "Clear search", "Try again". */
  action?: ReactNode;
}

/** The tile that stands in for the rows. Pass it to `TableBody` as `empty` or `error`. */
export function TableEmpty({
  tone = 'neutral',
  icon,
  title,
  description,
  action,
  className,
  ...props
}: TableEmptyProps) {
  const color = useColor(tone === 'danger' ? 'danger' : 'text-muted');
  return (
    <View {...props} className={cn('items-center gap-2 rounded-lg bg-row px-4 py-10', className)}>
      <View
        aria-hidden
        className="size-12 items-center justify-center rounded-full bg-surface-raised"
      >
        {renderIcon(icon ?? (tone === 'danger' ? <TriangleAlert /> : <Search />), {
          size: 20,
          color,
        })}
      </View>
      <Heading level="h5" className="text-center">
        {title}
      </Heading>
      {present(description) ? (
        <Text size="sm" tone="muted" className="text-center">
          {description}
        </Text>
      ) : null}
      {present(action) ? <View className="pt-3">{action}</View> : null}
    </View>
  );
}
