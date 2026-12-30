// The panel that slides in from the left, the right or the top, and is swiped
// back the way it came. The one from the bottom edge is a sheet.
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition, springs, timing } from '../../../lib/motion';
import { useKeyboardHeight } from '../../../lib/use-keyboard-height';
import { Backdrop } from '../shared/backdrop';

export type PanelSide = 'top' | 'left' | 'right';

/** A side drawer leaves this much of the page in sight. */
const strip = 40;
/** How far from the edges a floating one sits. */
const float = 12;
/** The web library's `w-70`. */
const width = 280;

const corners: Record<PanelSide, string> = {
  right: 'rounded-s-xl',
  left: 'rounded-e-xl',
  top: 'rounded-b-xl',
};

/** A swipe this fast closes it, however short. */
const flick = 500;

export interface DrawerPanelProps {
  open: boolean;
  onClose: () => void;
  side: PanelSide;
  floating: boolean;
  /** Whether a press outside and a swipe close it. */
  dismissible: boolean;
  /** The grip of a top drawer. */
  handle: boolean;
  label: string | undefined;
  className?: string;
  /** The title row. */
  header: ReactNode;
  /** The buttons under what scrolls. */
  footer: ReactNode;
  children: ReactNode;
}

export function DrawerPanel({
  open,
  onClose,
  side,
  floating,
  dismissible,
  handle,
  label,
  className,
  header,
  footer,
  children,
}: DrawerPanelProps) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const vertical = side === 'top';
  const margin = floating ? float : 0;
  const widest = window.width - (floating ? float * 2 : strip);
  const panelWidth = vertical ? window.width - margin * 2 : Math.min(width, widest);
  const [height, setHeight] = useState<number>();
  // As far as it has to travel to be off the screen.
  const size = (vertical ? (height ?? window.height) : panelWidth) + margin;
  // The way it swipes out: right and down are positive.
  const way = side === 'right' ? 1 : -1;

  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  useEffect(() => {
    if (!open) {
      progress.value = reduced
        ? withTiming(0, timing('base', 'exit'))
        : withSpring(0, springs.close);
      return;
    }
    drag.set(0);
    const frame = requestAnimationFrame(() => {
      progress.value = reduced
        ? withTiming(1, timing('base', 'enter'))
        : withSpring(1, springs.open);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, reduced, progress, drag]);

  const swipe = usePanGesture({
    enabled: dismissible && open,
    activeOffsetX: vertical ? undefined : [-12, 12],
    failOffsetX: vertical ? [-12, 12] : undefined,
    activeOffsetY: vertical ? [-12, 12] : undefined,
    failOffsetY: vertical ? undefined : [-12, 12],
    onUpdate: (event) => {
      'worklet';
      const along = vertical ? event.translationY : event.translationX;
      drag.set(Math.max(0, along * way));
    },
    onDeactivate: (event) => {
      'worklet';
      const velocity = (vertical ? event.velocityY : event.velocityX) * way;
      const out = !event.canceled && drag.value > 0 && (drag.value > size / 3 || velocity > flick);
      if (!out) {
        drag.set(withSpring(0, { ...springs.close, velocity }));
        return;
      }
      // It goes on the way the finger sent it.
      drag.set(withSpring(size, { ...springs.close, velocity }));
      scheduleOnRN(onClose);
    },
  });

  const shown = useDerivedValue(() => progress.value * (1 - Math.min(drag.value / size, 1)));

  const motion = useAnimatedStyle(() => {
    if (reduced) return { opacity: progress.value, transform: [{ translateX: 0 }] };
    const away = way * ((1 - progress.value) * size + drag.value);
    return {
      // Not drawn before it has set out, so that nothing shows at its resting place.
      opacity: progress.value === 0 ? 0 : 1,
      transform: vertical ? [{ translateY: away }] : [{ translateX: away }],
    };
  });

  const inset = (edge: 'top' | 'bottom' | 'left' | 'right') => (floating ? 0 : insets[edge]);
  const place = vertical
    ? { top: floating ? insets.top + margin : 0, left: margin, maxHeight: window.height - 48 }
    : {
        top: floating ? insets.top + margin : 0,
        bottom: 0,
        [side]: margin,
      };

  const bottom = vertical ? 0 : Math.max(floating ? insets.bottom + margin : 0, keyboard);

  return (
    <>
      <Backdrop progress={shown} onPress={dismissible ? onClose : undefined} />
      <AnimatedView
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, { bottom }, moveTransition(['bottom'], 'base', reduced)]}
      >
        <GestureDetector gesture={swipe}>
          <Animated.View style={[{ position: 'absolute', width: panelWidth }, place, motion]}>
            <View
              testID="drawer"
              role="dialog"
              aria-label={label}
              onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
              className={cn(
                'shrink gap-3 bg-surface-raised p-5 shadow-soft-6',
                !vertical && 'flex-1',
                floating ? 'rounded-xl' : corners[side],
                className,
              )}
              style={{
                paddingTop: 20 + inset('top'),
                // A keyboard already keeps it off the bottom.
                paddingBottom:
                  vertical && handle ? 12 : 20 + (vertical || keyboard ? 0 : inset('bottom')),
                paddingLeft: 20 + (side === 'right' ? 0 : inset('left')),
                paddingRight: 20 + (side === 'left' ? 0 : inset('right')),
              }}
            >
              {header}
              {children}
              {footer}
              {vertical && handle ? (
                <View className="items-center" aria-hidden>
                  <View className="h-1 w-10 rounded-full bg-neutral-soft" />
                </View>
              ) : null}
            </View>
          </Animated.View>
        </GestureDetector>
      </AnimatedView>
    </>
  );
}
