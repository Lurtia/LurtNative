import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  AccessibilityInfo,
  View,
  type FlatList,
  type FlatListProps,
  type ListViewToken,
  type ViewProps,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { fade, layout, timing } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { durations } from '../../../theme/tokens';
import { useRowPresence, type Row } from './use-row-presence';

export type ScrollAlign = 'auto' | 'start' | 'center' | 'end';

/** Spread these on the element of a row, such as a `Card` or a `ListItem`. */
export interface VirtualListRowProps {
  /** Given with `onAction`. */
  onPress?: () => void;
}

export interface VirtualListRowState {
  index: number;
}

export interface VirtualListActions {
  /** @default 'auto', which scrolls only if the row is out of view */
  scrollToIndex: (index: number, options?: { align?: ScrollAlign }) => void;
  /** Scrolls to the row and moves the screen reader to it. */
  focusIndex: (index: number) => void;
}

/** Besides these, takes the props of a `FlatList`. */
export interface VirtualListProps<Item> extends Omit<
  FlatListProps<Item>,
  | 'data'
  | 'renderItem'
  | 'keyExtractor'
  | 'children'
  | 'ListEmptyComponent'
  | 'ListHeaderComponent'
  | 'stickyHeaderIndices'
  | 'CellRendererComponent'
  | 'viewabilityConfigCallbackPairs'
> {
  /** Added to the box around the list. Give it a height, or a `max-h-*`. */
  className?: string;
  items: readonly Item[];
  /** A key that stays with an item while the list changes. */
  getKey: (item: Item, index: number) => string;
  /** Draws a row, without vertical margins: space rows with `gap`. */
  renderItem: (item: Item, row: VirtualListRowProps, state: VirtualListRowState) => ReactNode;
  /** The height of a row, about. It says how many to draw at first. @default 48 */
  estimateSize?: number;
  /**
   * The height of every row, when they are all the same. A row far away is then
   * reached at once; without it the list has to draw its way there.
   */
  itemSize?: number;
  /** Between rows. @default 2 */
  gap?: number;
  /** A row was pressed. */
  onAction?: (item: Item, index: number) => void;
  /** Above the rows. */
  header?: ReactNode;
  /**
   * Whether the header stays at the top while the rows scroll under it, rather
   * than scrolling away with them.
   * @default true
   */
  stickyHeader?: boolean;
  /** Added to the box around the header, such as another background. */
  headerClassName?: string;
  /** Shown when there are no items. */
  empty?: ReactNode;
  actionsRef?: Ref<VirtualListActions>;
  /** The list that scrolls. `style` goes to it too. */
  ref?: Ref<ComponentRef<typeof FlatList>>;
  'aria-label'?: ViewProps['aria-label'];
}

const appear = fade('base', 'fast');
const places = { start: 0, center: 0.5, end: 1 };
/** A scroll over more views than this would pass over rows that are not drawn yet. */
const reach = 2;

/**
 * A long list that draws only the rows near the view. Rows added or removed grow
 * in and out, and the others move with them. Name it with `aria-label`.
 */
export function VirtualList<Item>({
  className,
  items,
  getKey,
  renderItem,
  estimateSize = 48,
  itemSize,
  gap = 2,
  onAction,
  header,
  stickyHeader = true,
  headerClassName,
  empty,
  actionsRef,
  ref,
  'aria-label': label,
  ...props
}: VirtualListProps<Item>) {
  const { rows, reordered, swapping, exited, swap } = useRowPresence(items, getKey);
  const reduced = useReducedMotion();
  const list = useRef<ComponentRef<typeof FlatList<Row<Item>>>>(null);
  const elements = useRef(new Map<string, ComponentRef<typeof View>>());
  const [height, setHeight] = useState(0);

  // Another list altogether fades over rather than swapping in place.
  const opacity = useSharedValue(1);
  const taken = useEffectEvent(swap);
  useEffect(() => {
    if (swapping) {
      opacity.set(withTiming(0, timing('fast', 'exit')));
      const timer = setTimeout(taken, durations.fast);
      return () => clearTimeout(timer);
    }
    // Two frames on: a fade that starts while the new rows are still being
    // mounted is over before any of it is drawn.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => opacity.set(withTiming(1, timing('base', 'enter'))));
    });
    return () => cancelAnimationFrame(frame);
  }, [swapping, opacity]);
  const faded = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const seen = useRef<{ first: number; last: number }>({ first: 0, last: 0 });
  const [viewability] = useState(() => [
    {
      viewabilityConfig: { itemVisiblePercentThreshold: 100 },
      onViewableItemsChanged: ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
        const shown = viewableItems.map((token) => token.index ?? 0);
        if (shown.length) seen.current = { first: Math.min(...shown), last: Math.max(...shown) };
      },
    },
  ]);
  // The rows as they are by the time a jump is made, which a change may have beaten.
  const latest = useRef(rows);
  useLayoutEffect(() => {
    latest.current = rows;
  }, [rows]);
  const retry = useRef<ReturnType<typeof setTimeout>>(undefined);
  const jump = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(retry.current);
      clearTimeout(jump.current);
    },
    [],
  );
  /** Brings the list back should a jump be called off while it is faded out. */
  const stay = () => {
    if (jump.current === undefined) return;
    clearTimeout(jump.current);
    jump.current = undefined;
    opacity.set(withTiming(1, timing('fast', 'enter')));
  };

  const scrollToIndex = (index: number, align: ScrollAlign = 'auto') => {
    if (index < 0 || index >= items.length) return;
    let viewPosition: number;
    if (align === 'auto') {
      const { first, last } = seen.current;
      if (index >= first && index <= last) return;
      viewPosition = index > last ? 1 : 0;
    } else viewPosition = places[align];
    // The rows also hold what is still on its way out.
    const at = rows.findIndex((row) => !row.leaving && row.index === index);
    stay();
    const { first, last } = seen.current;
    const view = Math.ceil((height || 600) / ((itemSize ?? estimateSize) + gap));
    if (index >= first - reach * view && index <= last + reach * view) {
      list.current?.scrollToIndex({ index: at, viewPosition, animated: !reduced });
      return;
    }
    // Too far to scroll: fade out, go there at once, and fade in once it is drawn.
    opacity.set(withTiming(0, timing('fast', 'exit')));
    jump.current = setTimeout(() => {
      jump.current = undefined;
      const now = latest.current.findIndex((row) => !row.leaving && row.index === index);
      if (now >= 0) list.current?.scrollToIndex({ index: now, viewPosition, animated: false });
      opacity.set(withDelay(durations.fast, withTiming(1, timing('base', 'enter'))));
    }, durations.fast);
  };
  // The list is also needed here, so the caller's ref is handed the same one.
  useImperativeHandle(ref, () => list.current as unknown as ComponentRef<typeof FlatList>, []);
  useImperativeHandle(actionsRef, () => ({
    scrollToIndex: (index, options) => scrollToIndex(index, options?.align),
    focusIndex: (index) => {
      scrollToIndex(index);
      const item = items[index];
      if (item === undefined) return;
      clearTimeout(retry.current);
      retry.current = setTimeout(() => {
        const element = elements.current.get(getKey(item, index));
        if (element) AccessibilityInfo.sendAccessibilityEvent(element, 'focus');
      }, 350);
    },
  }));

  return (
    <View className={cn('min-h-0 w-full', className)}>
      <Animated.FlatList
        ref={list}
        role="list"
        aria-label={label}
        initialNumToRender={Math.ceil((height || 600) / ((itemSize ?? estimateSize) + gap)) + 2}
        keyboardShouldPersistTaps="handled"
        {...(itemSize !== undefined && {
          getItemLayout: (_: unknown, index: number) => ({
            length: itemSize + gap,
            offset: (itemSize + gap) * index,
            index,
          }),
        })}
        {...(props as object)}
        data={rows}
        keyExtractor={(row) => row.key}
        onLayout={(event) => {
          props.onLayout?.(event);
          setHeight(event.nativeEvent.layout.height);
        }}
        viewabilityConfigCallbackPairs={viewability}
        onScrollBeginDrag={(event) => {
          // A finger on the list ends the search for a far row.
          clearTimeout(retry.current);
          stay();
          props.onScrollBeginDrag?.(event);
        }}
        onScrollToIndexFailed={(info) => {
          props.onScrollToIndexFailed?.(info);
          // Not measured that far yet: go near, then to the row itself.
          list.current?.scrollToOffset({
            offset: info.averageItemLength * info.index,
            animated: false,
          });
          clearTimeout(retry.current);
          retry.current = setTimeout(
            () => list.current?.scrollToIndex({ index: info.index, animated: !reduced }),
            80,
          );
        }}
        // Only for a change of order: left on, rows would trail behind a
        // neighbour that animates its own height.
        itemLayoutAnimation={reordered && !reduced ? layout('base') : undefined}
        ListHeaderComponent={
          present(header) ? (
            <View className={cn('bg-surface-raised pb-0.5', headerClassName)}>{header}</View>
          ) : undefined
        }
        stickyHeaderIndices={present(header) && stickyHeader ? [0] : undefined}
        ListEmptyComponent={
          present(empty) ? (
            <AnimatedView entering={appear.entering}>{empty}</AnimatedView>
          ) : undefined
        }
        renderItem={({ item: row }) => (
          <Collapse open={!row.leaving} appear={row.fresh} onClosed={() => exited(row.key)}>
            <View
              ref={(element) => {
                if (element) elements.current.set(row.key, element);
                return () => void elements.current.delete(row.key);
              }}
              role="listitem"
              // Below every row, so that none moves when its neighbour leaves.
              style={{ paddingBottom: gap }}
            >
              {renderItem(
                row.item,
                onAction ? { onPress: () => onAction(row.item, row.index) } : {},
                { index: row.index },
              )}
            </View>
          </Collapse>
        )}
        style={[faded, props.style]}
      />
    </View>
  );
}
