import { useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type ViewProps,
  type ScrollView,
} from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { timing } from '../../../lib/motion';

/** The axes a scroll area scrolls. */
export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

type Axis = 'vertical' | 'horizontal';
type Scrolled = (event: NativeSyntheticEvent<NativeScrollEvent>) => void;

export interface ScrollAreaProps extends Omit<ViewProps, 'children'> {
  /** Added to the root. Give it the size: a height or `max-h-*`, a width if need be. */
  className?: string;
  /** @default 'vertical' */
  orientation?: ScrollAreaOrientation;
  /**
   * A raised card with 8px of padding, the scrollbar inset from its round
   * corners. Turn it off inside a card or a sheet: the scrollbar then sits at
   * the edge, with room for it beside the content.
   * @default true
   */
  surface?: boolean;
  /** For the `ScrollView` of the first axis: `ref`, `refreshControl` and the like. */
  viewportProps?: Omit<ScrollViewProps, 'onScroll' | 'horizontal'> & {
    ref?: Ref<ComponentRef<typeof ScrollView>>;
  };
  /** For the box around the content, which holds the padding. */
  contentProps?: ViewProps & { className?: string };
  onScroll?: Scrolled;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const gutters = {
  surface: {
    vertical: 'p-surface pe-4',
    horizontal: 'p-surface pb-4',
    both: 'p-surface pe-4 pb-4',
  },
  bare: { vertical: 'pe-5', horizontal: 'pb-7.5', both: 'pe-5 pb-7.5' },
} satisfies Record<string, Record<ScrollAreaOrientation, string>>;

// Where the thumbs run. With both, each stays clear of the other's end.
const insets = {
  surface: {
    vertical: { top: 16, bottom: 16, end: 4 },
    horizontal: { start: 16, end: 16, bottom: 2 },
    bothVertical: { top: 18, bottom: 26, end: 4 },
    bothHorizontal: { start: 16, end: 24, bottom: 2 },
  },
  bare: {
    vertical: { top: 0, bottom: 0, end: 0 },
    horizontal: { start: 0, end: 0, bottom: 2 },
    bothVertical: { top: 0, bottom: 14, end: 0 },
    bothHorizontal: { start: 0, end: 12, bottom: 2 },
  },
};

type Inset = Partial<Record<'top' | 'bottom' | 'start' | 'end', number>>;

/** A thumb is never shorter than this. */
const shortest = 24;
/** How long it stays after the last movement. */
const linger = 900;

// Made here: `timing` cannot be called from the UI thread.
const appear = timing('fast', 'enter');
const vanish = timing('slow', 'exit');

const flash = () => {
  'worklet';
  // The wait is kept under reduced motion: it is not a movement.
  return withSequence(
    ReduceMotion.Never,
    withTiming(1, appear),
    withDelay(linger, withTiming(0, vanish), ReduceMotion.Never),
  );
};

interface Track {
  offset: SharedValue<number>;
  view: SharedValue<number>;
  content: SharedValue<number>;
  shown: SharedValue<number>;
}

function useTrack(): Track {
  const offset = useSharedValue(0);
  const view = useSharedValue(0);
  const content = useSharedValue(0);
  const shown = useSharedValue(0);
  return { offset, view, content, shown };
}

function Thumb({ axis, inset, track }: { axis: Axis; inset: Inset; track: Track }) {
  const vertical = axis === 'vertical';
  const { offset, view, content, shown } = track;
  const before = (vertical ? inset.top : inset.start) ?? 0;
  const after = (vertical ? inset.bottom : inset.end) ?? 0;

  const style = useAnimatedStyle(() => {
    const room = view.value - before - after;
    const over = content.value - view.value;
    const length =
      over > 0.5 && room > 0
        ? Math.min(room, Math.max(shortest, (room * view.value) / content.value))
        : 0;
    const share = over > 0 ? Math.min(1, Math.max(0, offset.value / over)) : 0;
    const at = share * (room - length);
    return vertical
      ? { height: length, opacity: length ? shown.value : 0, transform: [{ translateY: at }] }
      : { width: length, opacity: length ? shown.value : 0, transform: [{ translateX: at }] };
  });

  return (
    <View
      aria-hidden
      pointerEvents="none"
      className={cn('absolute', vertical ? 'w-3 items-center' : 'h-3 justify-center')}
      style={
        vertical
          ? { top: inset.top, bottom: inset.bottom, end: inset.end }
          : { start: inset.start, end: inset.end, bottom: inset.bottom }
      }
    >
      <AnimatedView
        testID={`scroll-thumb-${axis}`}
        className={cn('rounded-full bg-neutral-soft', vertical ? 'w-1.5' : 'h-1.5')}
        style={style}
      />
    </View>
  );
}

/** The handlers of one `ScrollView`, which feed its thumb. */
function useScrolling(axis: Axis, track: Track, onScroll: Scrolled | undefined) {
  const forward = (nativeEvent: NativeScrollEvent) =>
    onScroll?.({ nativeEvent } as NativeSyntheticEvent<NativeScrollEvent>);
  const listening = onScroll !== undefined;
  const { offset, shown } = track;
  const handler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const next = axis === 'vertical' ? event.contentOffset.y : event.contentOffset.x;
      if (Math.abs(next - offset.value) > 0.5) shown.set(flash());
      offset.set(next);
      if (listening) {
        const { contentOffset, contentSize, layoutMeasurement } = event;
        scheduleOnRN(forward, {
          contentOffset,
          contentSize,
          layoutMeasurement,
        } as NativeScrollEvent);
      }
    },
  });

  // The thumb shows once at the start, to say that there is more.
  const flashed = useRef(false);
  const hint = () => {
    const { view, content } = track;
    if (flashed.current || view.get() <= 0 || content.get() - view.get() <= 0.5) return;
    flashed.current = true;
    shown.set(flash());
  };

  return {
    onScroll: handler,
    scrollEventThrottle: 16,
    showsVerticalScrollIndicator: false,
    showsHorizontalScrollIndicator: false,
    onSize: (size: number) => {
      track.view.set(size);
      hint();
    },
    onContent: (size: number) => {
      track.content.set(size);
      hint();
    },
  };
}

/**
 * A clipped region with its own thin scrollbar, which shows while it scrolls.
 * Name it with `aria-label` where what it holds does not say what it is.
 */
export function ScrollArea({
  className,
  orientation = 'vertical',
  surface = true,
  viewportProps,
  contentProps,
  onScroll,
  children,
  ...props
}: ScrollAreaProps) {
  const look = surface ? 'surface' : 'bare';
  const both = orientation === 'both';
  const first: Axis = orientation === 'horizontal' ? 'horizontal' : 'vertical';

  const main = useTrack();
  const across = useTrack();
  const outer = useScrolling(first, main, onScroll);
  const inner = useScrolling('horizontal', across, onScroll);

  const content = (
    <View
      {...contentProps}
      className={cn(
        gutters[look][orientation],
        // Sideways, the content is as wide as what it holds.
        orientation !== 'vertical' && 'self-start',
        contentProps?.className,
      )}
    >
      {children}
    </View>
  );

  const { onSize, onContent, ...outerScroll } = outer;
  const { onSize: onInnerSize, onContent: onInnerContent, ...innerScroll } = inner;

  return (
    <View
      {...props}
      className={cn(
        'min-h-0 min-w-0',
        surface && 'rounded-xl bg-surface-raised shadow-elevation-1',
        className,
      )}
    >
      {/* The clip is inside, so that it does not cut the shadow off. */}
      <View className={cn('min-h-0 shrink grow overflow-hidden', surface && 'rounded-xl')}>
        <Animated.ScrollView
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
          {...viewportProps}
          {...outerScroll}
          horizontal={first === 'horizontal'}
          onLayout={(event) => {
            viewportProps?.onLayout?.(event);
            const { width, height } = event.nativeEvent.layout;
            onSize(first === 'horizontal' ? width : height);
          }}
          onContentSizeChange={(width, height) => {
            viewportProps?.onContentSizeChange?.(width, height);
            onContent(first === 'horizontal' ? width : height);
          }}
        >
          {both ? (
            <Animated.ScrollView
              horizontal
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              {...innerScroll}
              onLayout={(event) => onInnerSize(event.nativeEvent.layout.width)}
              onContentSizeChange={(width) => onInnerContent(width)}
            >
              {content}
            </Animated.ScrollView>
          ) : (
            content
          )}
        </Animated.ScrollView>
      </View>
      <Thumb axis={first} track={main} inset={insets[look][both ? 'bothVertical' : first]} />
      {both ? <Thumb axis="horizontal" track={across} inset={insets[look].bothHorizontal} /> : null}
    </View>
  );
}
