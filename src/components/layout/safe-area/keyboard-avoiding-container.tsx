import {
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Keyboard,
  Platform,
  useWindowDimensions,
  View,
  type KeyboardEvent,
  type ViewProps,
} from 'react-native';
import Animated, {
  Easing,
  KeyboardState,
  ReduceMotion,
  useAnimatedKeyboard,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '../../../lib/cn';
import { durations } from '../../../theme/tokens';

// Close to how the system moves its keyboard: most of the way at once, then a
// long settle. On the way down the footer stays a little behind, so that the
// keyboard never crosses it.
const rise = Easing.bezier(0.26, 0.92, 0.28, 1);
const sink = Easing.bezier(0.22, 0.48, 0.12, 1);

type Lift = (
  end: SharedValue<number | null>,
  floor: number,
) => Readonly<Pick<SharedValue<number>, 'get'>>;

/**
 * How far above its resting place the keyboard lifts the bottom. iOS says ahead
 * where the keyboard is going and how long it takes.
 */
const useAnnouncedLift: Lift = (end, floor) => {
  const lift = useSharedValue(0);
  useEffect(() => {
    const move = (to: number, event: KeyboardEvent, easing: typeof rise) => {
      lift.set(
        withTiming(to, {
          duration: event.duration || durations.base,
          easing,
          reduceMotion: ReduceMotion.System,
        }),
      );
    };
    const show = Keyboard.addListener('keyboardWillChangeFrame', (event) => {
      // How much of this box the keyboard covers, wherever the box is.
      const bottom = end.get();
      const covered = bottom === null ? 0 : bottom - event.endCoordinates.screenY;
      move(Math.max(0, covered - floor), event, rise);
    });
    const hide = Keyboard.addListener('keyboardWillHide', (event) => move(0, event, sink));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [end, floor, lift]);
  return lift;
};

/**
 * Android says nothing ahead: its events come once the keyboard is on its way, so
 * the bottom follows the keyboard itself, frame by frame.
 */
const useFollowedLift: Lift = (end, floor) => {
  const window = useWindowDimensions();
  // Deprecated for a package that every app would have to install.
  const keyboard = useAnimatedKeyboard();
  // Where the keyboard is by the time a layout is on the screen, a frame later.
  const height = useSharedValue(0);
  // How high it came the last time, so as not to run past that.
  const full = useSharedValue(0);

  useAnimatedReaction(
    () => ({ now: keyboard.height.get(), state: keyboard.state.get() }),
    ({ now, state }, before) => {
      if (state === KeyboardState.OPENING) {
        const ahead = 2 * now - (before?.now ?? now);
        const most = Math.max(now, full.get() || ahead);
        height.set(Math.max(height.get(), Math.min(ahead, most)));
        return;
      }
      if (state === KeyboardState.OPEN) full.set(now);
      height.set(now);
    },
  );

  return useDerivedValue(() => {
    const below = window.height - (end.get() ?? window.height);
    return Math.max(0, height.get() - below - floor);
  });
};

const useLift = Platform.OS === 'android' ? useFollowedLift : useAnnouncedLift;

export interface KeyboardAvoidingContainerProps extends ViewProps {
  className?: string;
  /** What stays at the bottom, above the keyboard: a button, a message field. */
  footer?: ReactNode;
  /** Keep clear of the home indicator while the keyboard is closed. @default true */
  safeArea?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * A column that gets shorter as the keyboard comes up, so that nothing in it is
 * covered: the content gives way and the footer rides on the keyboard. For a
 * whole form that scrolls, use `KeyboardAwareScrollView`.
 */
export function KeyboardAvoidingContainer({
  className,
  footer,
  safeArea = true,
  children,
  style,
  onLayout,
  ref,
  ...props
}: KeyboardAvoidingContainerProps) {
  const insets = useSafeAreaInsets();
  const view = useRef<ComponentRef<typeof View>>(null);
  // The box is also needed here, so the caller's ref is handed the same one.
  useImperativeHandle(ref, () => view.current as ComponentRef<typeof View>, []);
  // Where this box ends on the screen, measured ahead, so that the keyboard can
  // be answered as soon as it speaks.
  const end = useSharedValue<number | null>(null);
  const floor = safeArea ? insets.bottom : 0;
  const lift = useLift(end, floor);

  const measure = () => {
    view.current?.measureInWindow((_x, y, _width, height) => {
      end.set(y + height);
    });
  };

  const room = useAnimatedStyle(() => ({ paddingBottom: floor + lift.get() }));

  return (
    <View
      {...props}
      ref={view}
      // Android measures nothing that the layout may flatten away.
      collapsable={false}
      onLayout={(event) => {
        measure();
        onLayout?.(event);
      }}
      className={cn('flex-1', className)}
      style={style}
    >
      <Animated.View style={[{ flex: 1 }, room]}>
        <View className="shrink grow">{children}</View>
        {footer}
      </Animated.View>
    </View>
  );
}
