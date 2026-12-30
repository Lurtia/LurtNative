import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { View, type LayoutChangeEvent, type ViewProps } from 'react-native';
import {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { durations } from '../theme/tokens';
import { AnimatedView } from './animated';
import { cn } from './cn';
import { movement, timing, type Duration } from './motion';

/** What the soft shadow of a card needs around it to fade out uncut: it falls downwards. */
export const shadowRoom = { around: 24, below: 44 } as const;

/** Room enough for any content to take its own width. */
const unbounded = 10000;

export interface CollapseProps extends Omit<ViewProps, 'children'> {
  /** Grows to its content, or shrinks to nothing and takes it away. */
  open: boolean;
  /** Grows in when it mounts open, as what is added to a list does. */
  appear?: boolean;
  /** Keeps the content, and its state, while closed. */
  keepMounted?: boolean;
  /** Collapses its width instead of its height. */
  horizontal?: boolean;
  duration?: Duration;
  onOpened?: () => void;
  onClosed?: () => void;
  /** The gap of the column around it, which closes with it. Not for `horizontal`. @default 0 */
  gap?: number;
  /**
   * Room around the content that is not cut off while it moves, for a shadow or
   * a focus ring. It takes no space in the layout. It is padding of the content's
   * box, so give no other padding to that. Not for `horizontal`. @default 0
   */
  bleed?: number;
  /** The same below the content, where a shadow falls further. @default bleed */
  bleedBottom?: number;
  /** A layout animation of the outer box, such as the glide of a reorder. */
  layout?: ComponentProps<typeof AnimatedView>['layout'];
  /** Of the box around the content, which is measured. */
  className?: string;
  /** Of the outer box, which grows and shrinks. */
  boxClassName?: string;
  children?: ReactNode;
}

/**
 * Content that grows into its place and shrinks out of it, so that what is
 * beside it moves with it instead of jumping. Once open it takes the size of its
 * content by itself, so what animates inside is followed frame by frame. On its
 * way out it keeps showing its last children, so they may go as it closes.
 */
export function Collapse({
  open,
  appear = false,
  keepMounted = false,
  horizontal = false,
  duration = 'base',
  onOpened,
  onClosed,
  gap = 0,
  bleed = 0,
  bleedBottom = bleed,
  layout,
  className,
  boxClassName,
  style,
  onLayout,
  children,
  ...props
}: CollapseProps) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(open || keepMounted);
  if (open && !mounted) setMounted(true);
  // What it showed last, so that it does not empty while it closes.
  const [kept, setKept] = useState(children);
  if (open && kept !== children) setKept(children);

  const [full] = useState(open && !appear);
  const size = useSharedValue(-1);
  const across = useSharedValue(0);
  const progress = useSharedValue(full ? 1 : 0);
  const opacity = useSharedValue(full ? 1 : 0);
  // Fully open and at rest: the box has no size of its own.
  const settled = useSharedValue(full);
  const [measured, setMeasured] = useState(false);
  const wasOpen = useRef(full);
  const last = useRef({ size: -1, at: 0 });

  const callbacks = useRef({ onOpened, onClosed, keepMounted });
  useLayoutEffect(() => {
    callbacks.current = { onOpened, onClosed, keepMounted };
  });
  const [events] = useState(() => ({
    opened: () => callbacks.current.onOpened?.(),
    closed: () => {
      if (!callbacks.current.keepMounted) {
        setMounted(false);
        // What comes back is measured anew.
        setMeasured(false);
        last.current = { size: -1, at: 0 };
      }
      callbacks.current.onClosed?.();
    },
  }));

  useEffect(() => {
    const { opened, closed } = events;
    if (open) {
      wasOpen.current = true;
      // It grows once it knows how far.
      if (!measured) return;
      opacity.value = withTiming(1, timing(duration, 'enter'));
      progress.value = withTiming(1, movement(duration), (finished) => {
        if (!finished) return;
        settled.value = true;
        scheduleOnRN(opened);
      });
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    settled.value = false;
    const done = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(closed);
    };
    opacity.value = withTiming(0, timing(reduced ? 'fast' : duration, 'exit'));
    // Without motion it fades out, then its room closes at once.
    progress.value = reduced
      ? withDelay(
          durations.fast,
          withTiming(0, { duration: 0, reduceMotion: ReduceMotion.Never }, done),
          ReduceMotion.Never,
        )
      : withTiming(0, movement(duration), done);
  }, [open, measured, reduced, duration, events, opacity, progress, settled]);

  const measure = (event: LayoutChangeEvent) => {
    onLayout?.(event);
    const { width, height } = event.nativeEvent.layout;
    const next = horizontal ? width : height;
    if (horizontal) across.value = height;
    // What is leaving keeps the size it had.
    if (!open && !keepMounted && last.current.size >= 0) return;
    const now = Date.now();
    // Content that is itself on the move is followed, not chased with a second
    // animation. At rest the size is only remembered, for the way out.
    const direct = last.current.size < 0 || now - last.current.at < 50 || settled.value || !open;
    last.current = { size: next, at: now };
    size.value = direct ? next : withTiming(next, movement('base'));
    if (!measured) setMeasured(true);
  };

  // Left alone where there are none, for a margin of `boxClassName`.
  const spaced = !horizontal && (gap > 0 || bleed > 0 || bleedBottom > 0);
  const box = useAnimatedStyle(() => {
    const share = progress.value;
    const margins = spaced
      ? { marginTop: -gap * (1 - share) - bleed * share, marginBottom: -bleedBottom * share }
      : {};
    // `auto` rather than nothing: a style that is left out keeps its last value.
    if (settled.value) {
      // At rest nothing is cut off, so a shadow can reach past the box.
      return horizontal
        ? { width: 'auto', height: 'auto', opacity: opacity.value, overflow: 'visible' }
        : { ...margins, height: 'auto', opacity: opacity.value, overflow: 'visible' };
    }
    // Not measured yet: nothing at all.
    if (size.value < 0) {
      return horizontal
        ? { width: 0, opacity: 0, overflow: 'hidden' }
        : { ...margins, height: 0, opacity: 0, overflow: 'hidden' };
    }
    const length = size.value * share;
    return horizontal
      ? { width: length, height: across.value, opacity: opacity.value, overflow: 'hidden' }
      : { ...margins, height: length, opacity: opacity.value, overflow: 'hidden' };
  });

  // While the box has a size of its own the content is taken out of its flow: a
  // text inside a box that is too small would otherwise be measured as cut off.
  const sheet = useAnimatedStyle(() => {
    if (settled.value) {
      return horizontal
        ? { position: 'relative', width: 'auto', flexDirection: 'row' }
        : { position: 'relative' };
    }
    return horizontal
      ? { position: 'absolute', top: 0, left: 0, width: unbounded, flexDirection: 'row' }
      : { position: 'absolute', top: 0, left: 0, right: 0 };
  });

  if (!mounted) return null;

  return (
    <AnimatedView
      layout={layout}
      className={cn(horizontal && 'flex-row', boxClassName)}
      style={[bleed > 0 && !horizontal ? { marginHorizontal: -bleed } : undefined, box]}
      // What has closed is out of reach, though kept. The room of `bleed` lies over
      // what is beside it, which can still be pressed.
      pointerEvents={open ? 'box-none' : 'none'}
      aria-hidden={!open}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
    >
      <AnimatedView pointerEvents="box-none" style={sheet}>
        <View
          pointerEvents="box-none"
          {...props}
          className={className}
          style={[spaced ? { padding: bleed, paddingBottom: bleedBottom } : undefined, style]}
          onLayout={measure}
        >
          {/* What stays mounted while closed goes on changing. */}
          {open || keepMounted ? children : kept}
        </View>
      </AnimatedView>
    </AnimatedView>
  );
}
