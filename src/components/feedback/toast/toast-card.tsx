import Bell from 'lucide-react-native/icons/bell';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';
import Info from 'lucide-react-native/icons/info';
import LoaderCircle from 'lucide-react-native/icons/loader-circle';
import TriangleAlert from 'lucide-react-native/icons/triangle-exclamation-point';
import X from 'lucide-react-native/icons/x';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cubicBezier,
  Easing,
  FadeIn,
  FadeOut,
  Keyframe,
  LayoutAnimationConfig,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, springs, timing } from '../../../lib/motion';
import { popupEdge } from '../../../lib/popup-edge';
import { present } from '../../../lib/present';
import { Spinner } from '../../../lib/spinner';
import { useScreenReader } from '../../../lib/use-screen-reader';
import { durations } from '../../../theme/tokens';
import type { ColorToken } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Button } from '../../forms/button/button';
import { IconButton } from '../../forms/button/icon-button';
import { Text } from '../../typography/text';
import type { ToastObject } from './toast-manager';

const tones = {
  neutral: [Bell, 'text-muted'],
  success: [CircleCheck, 'success'],
  warning: [TriangleAlert, 'warning'],
  danger: [CircleX, 'danger'],
  info: [Info, 'info'],
  loading: [LoaderCircle, 'accent'],
} as const satisfies Record<string, readonly [typeof Bell, ColorToken]>;

/** How a toast looks, which its `type` picks; `error` looks as `danger` does. */
export type ToastTone = keyof typeof tones;

function toneOf(type: string | undefined): ToastTone {
  if (type === 'error') return 'danger';
  return type !== undefined && type in tones ? (type as ToastTone) : 'neutral';
}

const swap = fade('quick', 'fast');
// The old words are gone before the new ones show, or they lie on each other.
const arrive = fade('quick', 'fast').entering.delay(durations.fast);

function ToneIcon({ tone }: { tone: ToastTone }) {
  const [Icon, token] = tones[tone];
  const color = useColor(token);
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className="size-5"
    >
      {/* The icon of a new tone cross-fades with the old one. */}
      <AnimatedView
        key={tone}
        testID={`toast-icon-${tone}`}
        entering={swap.entering}
        exiting={swap.exiting}
        className="absolute"
      >
        {tone === 'loading' ? (
          <Spinner size={20} color={color} />
        ) : (
          <Icon size={20} color={color} />
        )}
      </AnimatedView>
    </View>
  );
}

/** A line of text that cross-fades with the one before it. */
function Line({ children, title }: { children: ReactNode; title?: boolean }) {
  return (
    <AnimatedView
      key={typeof children === 'string' ? children : 'node'}
      entering={arrive}
      exiting={swap.exiting}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text
          size={title ? 'md' : 'sm'}
          weight={title ? 'semibold' : 'regular'}
          tone={title ? 'default' : 'muted'}
          className={title ? 'leading-[18px]' : 'leading-4'}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </AnimatedView>
  );
}

// The curve of a toast on the move: the web library's, not one of the motion
// tokens. It starts from rest and ends at rest.
const curve = Easing.bezier(0.4, 0, 0.2, 1);
const glide = cubicBezier(0.4, 0, 0.2, 1);
// Made here: a gesture runs on the UI thread, which cannot call `timing` itself.
const fadeAway = timing('base');
// The others close the gap a toast leaves while it leaves it.
const reflow = { duration: durations.slow, easing: curve, reduceMotion: ReduceMotion.System };

function presence(direction: number, reduced: boolean) {
  if (reduced) {
    return {
      entering: FadeIn.duration(durations.quick).reduceMotion(ReduceMotion.Never),
      exiting: FadeOut.duration(durations.base).reduceMotion(ReduceMotion.Never),
    };
  }
  return {
    entering: new Keyframe({
      0: { opacity: 0, transform: [{ translateY: direction * 80 }] },
      100: { opacity: 1, transform: [{ translateY: 0 }], easing: curve },
    }).duration(durations.slow),
    exiting: new Keyframe({
      0: { opacity: 1, transform: [{ translateY: 0 }] },
      100: { opacity: 0, transform: [{ translateY: direction * 16 }], easing: curve },
    }).duration(durations.slow),
  };
}

/** What a toast keeps when it is drawn in another window: see `ToastStack`. */
export interface ToastClock {
  /** How long it still stays. */
  left: number;
  /** The `updateKey` and the duration that is for. */
  of: string;
  /** What a screen reader was last told. */
  said: string;
}

export interface ToastCardProps {
  toast: ToastObject;
  clocks: Map<string, ToastClock>;
  /** Whether its clock runs and it is announced: one of its copies does so. */
  live: boolean;
  /** `1` for a stack at the bottom, `-1` for one at the top. */
  direction: 1 | -1;
  /** How far from the edge it sits, past the ones nearer to it. */
  offset: number;
  onHeight: (id: string, height: number) => void;
  /** Which side of the box it is in. */
  alignment: string;
  /** The side it can be swiped to: `0` is either. */
  side: -1 | 0 | 1;
  /** How long it stays when it does not say. */
  timeout: number;
  closeLabel: string;
  width: number;
  close: (id: string) => void;
}

export function ToastCard({
  toast,
  clocks,
  live,
  direction,
  offset,
  onHeight,
  alignment,
  side,
  timeout,
  closeLabel,
  width,
  close,
}: ToastCardProps) {
  const { id, title, description, type, actionProps, data, priority, updateKey } = toast;
  const reduced = useReducedMotion();
  const [touched, setTouched] = useState(false);
  const [swiped, setSwiped] = useState(false);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const gone = useSharedValue(1);
  const from = useSharedValue(offset);
  useEffect(() => {
    from.value = withTiming(offset, reflow);
  }, [offset, from]);

  const duration = toast.timeout ?? timeout;
  const reader = useScreenReader();
  // What can be acted on, such as an Undo, waits for a screen reader to get there.
  const stays = type === 'loading' || duration === 0 || (reader && actionProps !== undefined);
  const action = actionProps?.children;
  const said = [title, description, action].filter((part) => typeof part === 'string').join('. ');
  // The clock stops while a finger rests on it.
  useEffect(() => {
    if (!live) return;
    const of = `${updateKey} ${duration}`;
    const clock = clocks.get(id) ?? { left: duration, of, said: '' };
    clocks.set(id, clock);
    if (clock.of !== of) Object.assign(clock, { left: duration, of });
    if (stays || touched || swiped) return;
    const started = Date.now();
    const timer = setTimeout(() => close(id), clock.left);
    return () => {
      clearTimeout(timer);
      clock.left -= Date.now() - started;
    };
  }, [live, clocks, stays, touched, swiped, id, close, duration, updateKey]);

  useEffect(() => {
    const clock = clocks.get(id);
    if (!live || !said || !clock || clock.said === said) return;
    clock.said = said;
    AccessibilityInfo.announceForAccessibilityWithOptions(said, { queue: priority !== 'high' });
  }, [live, clocks, id, said, priority]);

  const dismiss = () => close(id);

  const swipe = Gesture.Pan()
    // A tap on the buttons stays a tap.
    .activeOffsetX([-12, 12])
    .activeOffsetY([-12, 12])
    // From here on the touch is the gesture's, and the view hears it as cancelled.
    .onStart(() => {
      'worklet';
      scheduleOnRN(setSwiped, true);
    })
    .onFinalize(() => {
      'worklet';
      scheduleOnRN(setSwiped, false);
    })
    .onUpdate((event) => {
      'worklet';
      const across = Math.abs(event.translationX) > Math.abs(event.translationY);
      const wrongSide = side !== 0 && event.translationX * side < 0;
      x.value = across && !wrongSide ? event.translationX : 0;
      y.value = !across && event.translationY * direction > 0 ? event.translationY : 0;
    })
    .onEnd((event, success) => {
      'worklet';
      const across = { ...springs.close, velocity: event.velocityX };
      const along = { ...springs.close, velocity: event.velocityY };
      const far =
        success &&
        (Math.abs(x.value) > 48 ||
          Math.abs(y.value) > 32 ||
          (x.value !== 0 && Math.abs(event.velocityX) > 500) ||
          (y.value !== 0 && Math.abs(event.velocityY) > 500));
      if (!far) {
        x.value = withSpring(0, across);
        y.value = withSpring(0, along);
        return;
      }
      // It goes on the way the finger sent it, and fades as it goes.
      if (x.value !== 0) x.value = withSpring(Math.sign(x.value) * (width + 32), across);
      else y.value = withSpring(direction * 120, along);
      gone.value = withTiming(0, fadeAway, () => {
        scheduleOnRN(dismiss);
      });
    });

  const placed = useAnimatedStyle(() =>
    direction === 1 ? { bottom: from.value } : { top: from.value },
  );
  const dragged = useAnimatedStyle(() => ({
    opacity: gone.value,
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  const motion = presence(direction, reduced);
  const label = actionProps?.children;

  return (
    // Each one is placed on its own, so that one leaving moves none of the others
    // until they glide into its room.
    <AnimatedView
      pointerEvents="box-none"
      entering={motion.entering}
      exiting={motion.exiting}
      className={cn('absolute inset-x-0', alignment)}
      style={placed}
    >
      <GestureDetector gesture={swipe}>
        <Animated.View
          style={[{ width }, dragged]}
          onTouchStart={() => setTouched(true)}
          onTouchEnd={() => setTouched(false)}
          onTouchCancel={() => setTouched(false)}
        >
          <AnimatedView
            testID="toast"
            onLayout={(event) => onHeight(id, event.nativeEvent.layout.height)}
            onAccessibilityEscape={dismiss}
            className={cn(
              'flex-row items-center gap-3 rounded-xl bg-surface-raised py-3 pe-3.5 ps-4 shadow-soft-4',
              popupEdge,
            )}
            style={{
              transitionProperty: ['height'],
              transitionDuration: reduced ? 0 : durations.base,
              transitionTimingFunction: glide,
            }}
          >
            {/* Its parts cross-fade within a toast that stays. One that leaves does
                so whole: theirs, being shorter, would cut its own off. */}
            <LayoutAnimationConfig skipExiting>
              <ToneIcon tone={toneOf(type)} />
              {/* Kept in the native tree, or the skipping would not find its lines. */}
              <View collapsable={false} className="min-w-0 flex-1 gap-0.5">
                {present(title) ? <Line title>{title}</Line> : null}
                {present(description) ? <Line>{description}</Line> : null}
              </View>
              {present(label) && actionProps ? (
                <AnimatedView entering={swap.entering} exiting={swap.exiting}>
                  <Button
                    variant="ghost"
                    size="xs"
                    {...actionProps}
                    onPress={(event) => {
                      actionProps.onPress?.(event);
                      actionProps.onClick?.(event);
                      if (!event?.defaultPrevented) dismiss();
                    }}
                  >
                    {label}
                  </Button>
                </AnimatedView>
              ) : null}
              {data?.closeButton === false ? null : (
                <AnimatedView entering={swap.entering} exiting={swap.exiting}>
                  <IconButton variant="ghost-neutral" aria-label={closeLabel} onPress={dismiss}>
                    <X />
                  </IconButton>
                </AnimatedView>
              )}
            </LayoutAnimationConfig>
          </AnimatedView>
        </Animated.View>
      </GestureDetector>
    </AnimatedView>
  );
}
