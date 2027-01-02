import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import { AccessibilityInfo, type LayoutChangeEvent, type ViewProps, type View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import type Animated from 'react-native-reanimated';
import {
  measure,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
  withTiming,
  type AnimatedRef,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { plainText } from '../../../lib/plain-text';
import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { movement, timing } from '../../../lib/motion';
import { usePresenceList } from '../../../lib/use-presence-list';
import { durations } from '../../../theme/tokens';
import { defaultLabels, type SortableListLabels } from './labels';
import { move, orderAt, reconcile, topOf } from './order';
import { SortableRowContext } from './sortable-context';
import type { SortableItemProps } from './sortable-item';

/** How an item moved. The positions count from 0. */
export interface SortableMove {
  /** The `value` of the item that was moved. */
  value: string;
  from: number;
  to: number;
}

export interface SortableListProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /**
   * The order, as the items' values. Items it does not name keep their place in
   * `children`.
   */
  value?: readonly string[];
  /** The order to begin with, when you do not control it. @default the order of `children` */
  defaultValue?: readonly string[];
  /** Called with the new order when an item is dropped somewhere else. */
  onValueChange?: (value: string[], move: SortableMove) => void;
  /** Keeps every item where it is. */
  disabled?: boolean;
  /** The words for handles and announcements, for translation. */
  labels?: Partial<SortableListLabels>;
  /**
   * The `ref` of the scroll view around the list, from `useAnimatedRef`. A drag
   * near its top or bottom then scrolls it.
   */
  scrollRef?: AnimatedRef<Animated.ScrollView>;
  /** `SortableItem`s. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** Between rows, the `gap-0.5` of the list. */
const gap = 2;
/** How near the edge of what scrolls the list the finger makes it scroll. */
const edge = 56;

// Made here: `movement` cannot be called from a gesture, on the UI thread.
const slide = movement('base');
const rise = timing('base');
const appear = timing('base', 'enter');
const vanish = timing('fast', 'exit');

interface Drag {
  order: SharedValue<string[]>;
  heights: SharedValue<Record<string, number>>;
  /** The key of the row that is held, or ''. */
  active: SharedValue<string>;
  /** Where the held row is drawn. */
  at: SharedValue<number>;
  /** Every row has a height, so each can be placed by itself. */
  ready: SharedValue<boolean>;
  grab: (key: string, top: number) => void;
  pull: (key: string, translation: number, fingerY: number) => void;
  release: (key: string, top: SharedValue<number>) => void;
}

type Item = ReactElement<SortableItemProps>;

function Row({
  item,
  drag,
  present,
  fresh,
  position,
  labels,
  disabled,
  lifted,
  onMeasure,
  onStep,
  onExited,
}: {
  item: Item;
  drag: Drag;
  present: boolean;
  fresh: boolean;
  position: { first: boolean; last: boolean };
  labels: SortableListLabels;
  disabled: boolean;
  lifted: boolean;
  onMeasure: (key: string, height: number) => void;
  onStep: (key: string, by: number) => void;
  onExited: (key: string) => void;
}) {
  const key = item.props.value;
  const { order, heights, active, at, ready, grab, pull, release } = drag;
  const top = useSharedValue(-1);
  // Above the others while it is held, and on its way down.
  const lift = useSharedValue(0);
  const opacity = useSharedValue(fresh ? 0 : 1);

  useAnimatedReaction(
    () => (active.value === key ? -1 : topOf(order.value, heights.value, key, gap)),
    (slot, before) => {
      if (slot < 0 || slot === before) return;
      top.set(top.value < 0 || !ready.value ? slot : withTiming(slot, slide));
    },
  );
  useAnimatedReaction(
    () => active.value === key,
    (held, before) => {
      if (held !== before && (held || before !== null)) lift.set(withTiming(held ? 1 : 0, rise));
    },
  );
  // A row that was added comes into view once it has a place.
  useAnimatedReaction(
    () => heights.value[key] !== undefined,
    (measured, before) => {
      if (fresh && measured && !before) opacity.set(withTiming(1, appear));
    },
  );
  const leaving = useRef(false);
  useEffect(() => {
    if (present) {
      // Put back before it was gone, as with "undo": it comes into view again.
      if (leaving.current) opacity.set(withTiming(1, appear));
      leaving.current = false;
      return;
    }
    leaving.current = true;
    opacity.set(withTiming(0, vanish));
    const timer = setTimeout(() => onExited(key), durations.fast + 20);
    return () => clearTimeout(timer);
  }, [present, opacity, onExited, key]);

  const style = useAnimatedStyle(() => {
    const placed = ready.value;
    const y = active.value === key ? at.value : top.value;
    return {
      position: placed ? 'absolute' : 'relative',
      opacity: opacity.value,
      zIndex: lift.value > 0 ? 1 : 0,
      transform: [{ translateY: placed ? Math.max(y, 0) : 0 }],
    };
  });

  const movable = present && !disabled;
  const activate = () => {
    'worklet';
    grab(key, top.value);
  };
  const update = (event: { translationY: number; absoluteY: number }) => {
    'worklet';
    pull(key, event.translationY, event.absoluteY);
  };
  const end = () => {
    'worklet';
    release(key, top);
  };
  const hold = Gesture.Pan()
    .enabled(movable)
    .activateAfterLongPress(250)
    .onStart(activate)
    .onUpdate(update)
    .onEnd(end);
  const handle = Gesture.Pan()
    .withTestId(`sortable-handle-${key}`)
    .enabled(movable)
    .minDistance(2)
    .onStart(activate)
    .onUpdate(update)
    .onEnd(end);

  return (
    <GestureDetector gesture={hold}>
      <AnimatedView
        className="left-0 right-0 top-0"
        style={style}
        pointerEvents={present ? 'auto' : 'none'}
        aria-hidden={!present}
        onLayout={(event: LayoutChangeEvent) => onMeasure(key, event.nativeEvent.layout.height)}
      >
        <SortableRowContext
          value={{
            labels,
            lifted,
            disabled,
            ...position,
            handle,
            step: (by) => onStep(key, by),
          }}
        >
          {item}
        </SortableRowContext>
      </AnimatedView>
    </GestureDetector>
  );
}

/**
 * A list whose items are put in order by dragging: by their handles, or anywhere
 * after a long press. Screen readers move an item with the actions of its handle.
 *
 * Its children are `SortableItem`s, shown in the order of `value`. Name the list
 * with `aria-label`.
 */
export function SortableList({
  className,
  children,
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  labels: given,
  scrollRef,
  style,
  ...props
}: SortableListProps) {
  const labels = { ...defaultLabels, ...given };
  const items = useMemo(
    () => Children.toArray(children).filter((child): child is Item => isValidElement(child)),
    [children],
  );
  const { entries, exited } = usePresenceList(items, (item) => item.props.value);
  const [own, setOwn] = useState(defaultValue);
  const shown = reconcile(
    value ?? own ?? [],
    items.map((item) => item.props.value),
  );
  const shownKey = shown.join('\n');
  const [lifted, setLifted] = useState<string>();
  // Grows with each drop, so that an order that was not taken is undone.
  const [drops, setDrops] = useState(0);

  const order = useSharedValue(shown);
  const heights = useSharedValue<Record<string, number>>({});
  const active = useSharedValue('');
  const at = useSharedValue(0);
  const ready = useSharedValue(false);
  const total = useSharedValue(0);
  const start = useSharedValue({ top: 0, scroll: 0 });
  const finger = useSharedValue({ translation: 0, y: 0 });
  const measured = useRef<Record<string, number>>({});

  const list = useAnimatedRef<Animated.View>();
  const offset = useScrollOffset(scrollRef ?? null);

  useLayoutEffect(() => {
    order.set(shownKey ? shownKey.split('\n') : []);
    if (order.value.every((key) => measured.current[key] !== undefined)) ready.set(true);
  }, [shownKey, drops, order, ready]);

  useAnimatedReaction(
    () => order.value.reduce((sum, key) => sum + (heights.value[key] ?? 0) + gap, -gap),
    (next, before) => {
      if (next === before) return;
      total.set(before === null || !ready.value ? next : withTiming(next, slide));
    },
  );

  const onMeasure = (key: string, height: number) => {
    if (measured.current[key] === height) return;
    measured.current = { ...measured.current, [key]: height };
    heights.set(measured.current);
    if (shown.every((other) => measured.current[other] !== undefined)) ready.set(true);
  };

  /** Puts the held row under the finger and finds where it would land. */
  const follow = () => {
    'worklet';
    const key = active.value;
    if (!key) return;
    const room = total.value - (heights.value[key] ?? 0);
    const to = start.value.top + finger.value.translation + offset.value - start.value.scroll;
    at.set(Math.max(0, Math.min(room, to)));
    const next = orderAt(order.value, heights.value, key, at.value, gap);
    if (next !== order.value) order.set(next);
  };

  const scrolling = useFrameCallback(() => {
    'worklet';
    if (!scrollRef || !active.value || !finger.value.y) return;
    const view = measure(scrollRef);
    const box = measure(list);
    if (!view || !box) return;
    const { y } = finger.value;
    // Only towards a part of the list that is out of sight.
    const above = box.pageY < view.pageY ? view.pageY + edge - y : 0;
    const below = box.pageY + box.height > view.pageY + view.height;
    const under = below ? y - (view.pageY + view.height - edge) : 0;
    const by = above > 0 ? -Math.min(above / 4, 14) : under > 0 ? Math.min(under / 4, 14) : 0;
    if (!by) return;
    scrollTo(scrollRef, 0, Math.max(0, offset.value + by), false);
    follow();
  }, false);

  const announce = (text: string) => AccessibilityInfo.announceForAccessibility(text);
  const nameOf = (key: string) => {
    const item = items.find((other) => other.props.value === key);
    return item?.props.label ?? plainText(item?.props.children) ?? key;
  };
  const commit = (key: string, next: string[], say: SortableListLabels['moved']) => {
    const from = shown.indexOf(key);
    const to = next.indexOf(key);
    announce(say(nameOf(key), to + 1, next.length));
    setDrops((count) => count + 1);
    if (from === to) return;
    if (value === undefined) setOwn(next);
    onValueChange?.(next, { value: key, from, to });
  };

  const events = useRef<{
    lift: (key: string) => void;
    drop: (key: string, next: string[]) => void;
  }>({ lift: () => {}, drop: () => {} });
  useLayoutEffect(() => {
    events.current = {
      lift: (key) => {
        // Frames are watched only while a row is held near what can scroll.
        if (scrollRef) scrolling.setActive(true);
        setLifted(key);
        announce(labels.pickedUp(nameOf(key), shown.indexOf(key) + 1, shown.length));
      },
      drop: (key, next) => {
        scrolling.setActive(false);
        setLifted(undefined);
        commit(key, next, labels.dropped);
      },
    };
  });
  const [report] = useState(() => ({
    lift: (key: string) => events.current.lift(key),
    drop: (key: string, next: string[]) => events.current.drop(key, next),
  }));

  const grab = (key: string, top: number) => {
    'worklet';
    if (active.value) return;
    start.set({ top, scroll: offset.value });
    finger.set({ translation: 0, y: 0 });
    at.set(top);
    active.set(key);
    scheduleOnRN(report.lift, key);
  };
  const pull = (key: string, translation: number, y: number) => {
    'worklet';
    if (active.value !== key) return;
    finger.set({ translation, y });
    follow();
  };
  const release = (key: string, top: SharedValue<number>) => {
    'worklet';
    if (active.value !== key) return;
    // It glides to its place from where it was let go.
    top.set(at.value);
    active.set('');
    scheduleOnRN(report.drop, key, order.value);
  };

  const height = useAnimatedStyle(() => ({ height: ready.value ? total.value : 'auto' }));
  const drag: Drag = { order, heights, active, at, ready, grab, pull, release };

  const byKey = new Map(entries.map((entry) => [entry.key, entry]));
  // In the order shown, then what is leaving. An item just added is not among the
  // entries until the render that follows this one.
  const rows = [
    ...shown.flatMap((key) => byKey.get(key) ?? []),
    ...entries.filter((entry) => !entry.present && !shown.includes(entry.key)),
  ];
  const forget = useCallback(
    (key: string) => {
      delete measured.current[key];
      exited(key);
    },
    [exited],
  );

  return (
    <AnimatedView
      ref={list}
      role="list"
      {...props}
      className={cn('gap-0.5', className)}
      style={[height, style]}
    >
      {rows.map((entry) => (
        <Row
          key={entry.key}
          item={entry.item}
          drag={drag}
          present={entry.present}
          fresh={entry.fresh}
          position={{ first: entry.key === shown[0], last: entry.key === shown.at(-1) }}
          labels={labels}
          disabled={disabled || Boolean(entry.item.props.disabled)}
          lifted={lifted === entry.key}
          onMeasure={onMeasure}
          onStep={(key, by) => {
            const from = shown.indexOf(key);
            const to = Math.max(0, Math.min(shown.length - 1, from + by));
            if (to !== from) commit(key, move(shown, from, to), labels.moved);
          }}
          onExited={forget}
        />
      ))}
    </AnimatedView>
  );
}
