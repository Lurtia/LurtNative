import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  BackHandler,
  I18nManager,
  Platform,
  useWindowDimensions,
  View,
  type ViewProps,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, springs, timing } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';

interface Split {
  narrow: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  progress: SharedValue<number>;
  width: number;
  primaryWidth: number;
}

const SplitContext = createContext<Split | null>(null);

function useSplit(part: string) {
  const split = useContext(SplitContext);
  if (!split) throw new Error(`${part} has to be inside a SplitView`);
  return split;
}

/**
 * Whether the two panes of the surrounding `SplitView` take turns, and how to
 * move between them. A detail shows its back button only when `narrow`.
 */
export function useSplitView() {
  const { narrow, open, setOpen } = useSplit('useSplitView');
  return { narrow, open, setOpen };
}

export interface SplitViewProps extends ViewProps {
  className?: string;
  /** Whether the detail is in front on a narrow screen, when controlled. */
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  /** Also told when a swipe or the Android back button closes the detail. */
  onOpenChange?: (open: boolean) => void;
  /** From this width of the view itself the two panes stand side by side. @default 640 */
  breakpoint?: number;
  /** The width of the first pane when side by side. @default 320 */
  primaryWidth?: number;
  /** How far from the edge a swipe back may start. @default 32 */
  swipeEdgeWidth?: number;
  /** A `SplitViewPrimary`, then a `SplitViewDetail`. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * A list and what is picked from it: side by side on a tablet, one over the
 * other on a phone, with a swipe from the edge to go back.
 */
export function SplitView({
  className,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  breakpoint = 640,
  primaryWidth = 320,
  swipeEdgeWidth = 32,
  children,
  onLayout,
  ...props
}: SplitViewProps) {
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number>();
  const width = measured ?? window.width;
  const narrow = width < breakpoint;
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const reduced = useReducedMotion();
  const progress = useSharedValue(open ? 1 : 0);
  const start = useSharedValue(0);
  // Counts swipes, so that the detail goes back if the caller keeps it open.
  const [swipes, setSwipes] = useState(0);
  const side = I18nManager.isRTL ? -1 : 1;

  useEffect(() => {
    const to = open ? 1 : 0;
    progress.set(
      reduced
        ? withTiming(to, timing('base'))
        : withSpring(to, open ? springs.open : springs.close),
    );
  }, [open, swipes, reduced, progress]);

  useEffect(() => {
    if (!narrow || !open || Platform.OS === 'web') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => back.remove();
  }, [narrow, open, setOpen]);

  const settle = (to: boolean) => {
    // One that went back to where it was changed nothing.
    if (to !== open) setOpen(to);
    setSwipes((count) => count + 1);
  };

  const swipe = Gesture.Pan()
    .enabled(narrow && open)
    .hitSlop(side > 0 ? { left: 0, width: swipeEdgeWidth } : { right: 0, width: swipeEdgeWidth })
    .activeOffsetX(16 * side)
    .failOffsetY([-16, 16])
    .onStart(() => {
      'worklet';
      start.set(progress.get());
    })
    .onUpdate((event) => {
      'worklet';
      const next = start.get() - (side * event.translationX) / width;
      progress.set(Math.min(1, Math.max(0, next)));
    })
    .onEnd((event, success) => {
      'worklet';
      const speed = side * event.velocityX;
      const to = !success ? true : Math.abs(speed) > 500 ? speed < 0 : progress.get() > 0.5;
      const velocity = -speed / width;
      progress.set(withSpring(to ? 1 : 0, { ...(to ? springs.open : springs.close), velocity }));
      scheduleOnRN(settle, to);
    });

  return (
    <SplitContext value={{ narrow, open, setOpen, progress, width, primaryWidth }}>
      <GestureDetector gesture={swipe}>
        <View
          {...props}
          onLayout={(event) => {
            setMeasured(event.nativeEvent.layout.width);
            onLayout?.(event);
          }}
          className={cn('flex-1 flex-row overflow-hidden bg-bg', className)}
        >
          {children}
        </View>
      </GestureDetector>
    </SplitContext>
  );
}

export interface SplitViewPrimaryProps extends ViewProps {
  className?: string;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The first pane: the list. */
export function SplitViewPrimary({ className, style, ...props }: SplitViewPrimaryProps) {
  const { narrow, open, progress, width, primaryWidth } = useSplit('SplitViewPrimary');
  const reduced = useReducedMotion();
  const side = I18nManager.isRTL ? -1 : 1;
  const behind = narrow && open;
  // It gives way a little as the detail comes over it, and dims.
  const giveWay = useAnimatedStyle(() => ({
    transform: [{ translateX: narrow && !reduced ? -side * width * 0.3 * progress.get() : 0 }],
  }));
  const dim = useAnimatedStyle(() => ({ opacity: narrow ? progress.get() : 0 }));

  return (
    <AnimatedView
      className={cn(!narrow && 'border-e border-line')}
      style={[
        narrow ? { flex: 1 } : { width: Math.min(primaryWidth, Math.round(width * 0.45)) },
        giveWay,
      ]}
      // What is under the detail is out of a screen reader's reach.
      aria-hidden={behind}
      accessibilityElementsHidden={behind}
      importantForAccessibility={behind ? 'no-hide-descendants' : 'auto'}
    >
      <View {...props} className={cn('flex-1', className)} style={style} />
      <AnimatedView pointerEvents="none" className="absolute inset-0 bg-overlay" style={dim} />
    </AnimatedView>
  );
}

export interface SplitViewDetailProps extends ViewProps {
  className?: string;
  /** What is shown, such as an id. Cross-fades the pane when it changes. */
  contentKey?: string | number;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The second pane: what is picked from the first one, or a word on what to pick. */
export function SplitViewDetail({
  className,
  contentKey,
  style,
  children,
  ...props
}: SplitViewDetailProps) {
  const { narrow, open, progress, width } = useSplit('SplitViewDetail');
  const reduced = useReducedMotion();
  const side = I18nManager.isRTL ? -1 : 1;

  // While it slides away on a phone it still shows what was in it, though the
  // screen has already let go of the selection.
  const [kept, setKept] = useState({ children, contentKey });
  const live = !narrow || open;
  if (live && (kept.children !== children || kept.contentKey !== contentKey)) {
    setKept({ children, contentKey });
  }
  const shown = live ? { children, contentKey } : kept;

  // Coming in on a phone, the slide is the change: nothing cross-fades with it.
  const [wasOpen, setWasOpen] = useState(open);
  useEffect(() => {
    const next = requestAnimationFrame(() => setWasOpen(open));
    return () => cancelAnimationFrame(next);
  }, [open]);
  const crossFade = !narrow || (open && wasOpen) ? fade() : undefined;

  const slide = useAnimatedStyle(() => {
    if (!narrow) return { opacity: 1, transform: [{ translateX: 0 }] };
    // Far enough to take its shadow with it.
    const away = (width + 40) * side;
    // Under reduced motion it fades where it is.
    return reduced
      ? { opacity: progress.get(), transform: [{ translateX: progress.get() ? 0 : away }] }
      : { opacity: 1, transform: [{ translateX: (1 - progress.get()) * away }] };
  });

  return (
    <AnimatedView
      className={cn('bg-bg', narrow ? 'absolute inset-0 shadow-soft-4' : 'min-w-0 flex-1')}
      style={slide}
      pointerEvents={narrow && !open ? 'none' : 'auto'}
      aria-hidden={narrow && !open}
      accessibilityElementsHidden={narrow && !open}
      importantForAccessibility={narrow && !open ? 'no-hide-descendants' : 'auto'}
    >
      <AnimatedView
        key={shown.contentKey}
        {...crossFade}
        {...props}
        className={cn('flex-1', className)}
        style={style}
      >
        {shown.children}
      </AnimatedView>
    </AnimatedView>
  );
}
