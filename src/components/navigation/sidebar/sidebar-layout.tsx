import {
  useContext,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  BackHandler,
  I18nManager,
  Keyboard,
  Platform,
  useWindowDimensions,
  View,
  type ViewProps,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { cn } from '../../../lib/cn';
import { springs, timing } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { LayoutContext, type SidebarHandle } from './sidebar-context';

export interface SidebarLayoutProps extends ViewProps {
  className?: string;
  /** Whether the drawer is open on a phone, when controlled. */
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * From this window width the sidebar stays beside the page; narrower, it is a
   * drawer. @default 768
   */
  breakpoint?: number;
  /** How far from the left edge a swipe that opens the drawer may start. @default 64 */
  swipeEdgeWidth?: number;
  /** Keep the sidebar and the content clear of the screen edges. @default true */
  safeArea?: boolean;
  /** A `Sidebar`, then a `SidebarContent`. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const widest = 300;

/**
 * The screen of an app with a sidebar: a drawer that swipes in on a phone, a
 * permanent column on a tablet.
 */
export function SidebarLayout({
  className,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  breakpoint = 768,
  swipeEdgeWidth = 64,
  safeArea = true,
  children,
  ...props
}: SidebarLayoutProps) {
  const window = useWindowDimensions();
  const drawer = window.width < breakpoint;
  const drawerWidth = Math.min(widest, Math.round(window.width * 0.84));
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const shown = drawer && open;
  const reduced = useReducedMotion();
  const progress = useSharedValue(shown ? 1 : 0);
  const start = useSharedValue(0);
  // Counts swipes, so that the drawer goes back if the caller keeps it as it was.
  const [swipes, setSwipes] = useState(0);
  const [handle, register] = useState<SidebarHandle | null>(null);
  // The drawer comes from the start edge.
  const side = I18nManager.isRTL ? -1 : 1;

  useEffect(() => {
    const to = shown ? 1 : 0;
    progress.set(
      reduced
        ? withTiming(to, timing('base'))
        : withSpring(to, shown ? springs.open : springs.close),
    );
  }, [shown, swipes, reduced, progress]);

  // Docked beside the page, it is no longer an open drawer: a window that narrows
  // again does not bring it back over the page unasked.
  const wasDrawer = useRef(drawer);
  const dock = useEffectEvent(() => {
    if (open) setOpen(false);
  });
  useEffect(() => {
    if (wasDrawer.current && !drawer) dock();
    wasDrawer.current = drawer;
  }, [drawer]);

  // It would lie over the drawer.
  useEffect(() => {
    if (shown) Keyboard.dismiss();
  }, [shown]);

  useEffect(() => {
    if (!shown || Platform.OS === 'web') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => back.remove();
  }, [shown, setOpen]);

  const settle = (to: boolean) => {
    // One that went back to where it was changed nothing.
    if (to !== open) setOpen(to);
    setSwipes((count) => count + 1);
  };

  const swipe = Gesture.Pan()
    .enabled(drawer)
    .activeOffsetX(open ? -16 * side : 16 * side)
    .failOffsetY([-16, 16])
    .onStart(() => {
      'worklet';
      start.set(progress.get());
    })
    .onUpdate((event) => {
      'worklet';
      const next = start.get() + (side * event.translationX) / drawerWidth;
      progress.set(Math.min(1, Math.max(0, next)));
    })
    .onEnd((event, success) => {
      'worklet';
      const speed = side * event.velocityX;
      const to = !success ? open : Math.abs(speed) > 500 ? speed > 0 : progress.get() > 0.5;
      const velocity = speed / drawerWidth;
      progress.set(withSpring(to ? 1 : 0, { ...(to ? springs.open : springs.close), velocity }));
      scheduleOnRN(settle, to);
    });
  // Opening starts at the edge, so that what scrolls sideways keeps its swipes.
  if (!open) {
    swipe.hitSlop(
      side > 0 ? { left: 0, width: swipeEdgeWidth } : { right: 0, width: swipeEdgeWidth },
    );
  }

  return (
    <LayoutContext
      value={{
        drawer,
        open: shown,
        setOpen,
        progress,
        drawerWidth,
        safeArea,
        handle,
        register,
      }}
    >
      <GestureDetector gesture={swipe}>
        <View {...props} className={cn('flex-1 flex-row bg-bg', className)}>
          {children}
        </View>
      </GestureDetector>
    </LayoutContext>
  );
}

export interface SidebarContentProps extends ViewProps {
  className?: string;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The page beside a Sidebar: a card on a tablet, the whole screen on a phone.
 * It scrolls nothing itself: give it a `ScrollView` or a list.
 */
export function SidebarContent({ className, style, ...props }: SidebarContentProps) {
  const layout = useContext(LayoutContext);
  const insets = useSafeAreaInsets();
  const card = layout !== null && !layout.drawer;
  const safe = layout?.safeArea ?? false;
  const hidden = layout?.open ?? false;

  return (
    <View
      {...props}
      // What is behind the open drawer is out of a screen reader's reach.
      aria-hidden={hidden}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      className={cn(
        'min-w-0 flex-1',
        card && 'overflow-hidden rounded-xl bg-surface-raised shadow-soft-4',
        className,
      )}
      style={[
        card
          ? {
              marginTop: (safe ? insets.top : 0) + 8,
              marginBottom: (safe ? insets.bottom : 0) + 8,
              marginStart: 8,
              marginEnd: (safe ? insets.right : 0) + 16,
            }
          : safe && {
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
              paddingLeft: insets.left,
              paddingRight: insets.right,
            },
        style,
      ]}
    />
  );
}
