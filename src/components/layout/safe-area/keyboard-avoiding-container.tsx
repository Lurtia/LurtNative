import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, Platform, View, type KeyboardEvent, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cn } from '../../../lib/cn';
import { durations } from '../../../theme/tokens';

// Close to how the system moves its keyboard: most of the way at once, then a
// long settle. On the way down the footer stays a little behind, so that the
// keyboard never crosses it.
const rise = Easing.bezier(0.26, 0.92, 0.28, 1);
const sink = Easing.bezier(0.22, 0.48, 0.12, 1);

export interface KeyboardAvoidingContainerProps extends ViewProps {
  className?: string;
  /** What stays at the bottom, above the keyboard: a button, a message field. */
  footer?: ReactNode;
  /** Keep clear of the home indicator while the keyboard is closed. @default true */
  safeArea?: boolean;
  children?: ReactNode;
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
  ...props
}: KeyboardAvoidingContainerProps) {
  const insets = useSafeAreaInsets();
  const view = useRef<ComponentRef<typeof View>>(null);
  // Where this box ends on the screen, measured ahead, so that the keyboard can
  // be answered as soon as it speaks.
  const end = useRef<number>(undefined);
  // How far above its resting place the keyboard lifts the bottom.
  const lift = useSharedValue(0);
  const floor = safeArea ? insets.bottom : 0;

  const measure = () => {
    view.current?.measureInWindow((_x, y, _width, height) => {
      end.current = y + height;
    });
  };

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const move = (to: number, event: KeyboardEvent, easing: typeof rise) => {
      // Android only says once the keyboard is there, and gives no time.
      lift.set(
        withTiming(to, {
          duration: event.duration || durations.base,
          easing,
          reduceMotion: ReduceMotion.System,
        }),
      );
    };
    const show = Keyboard.addListener(
      ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow',
      (event: KeyboardEvent) => {
        // How much of this box the keyboard covers, wherever the box is.
        const screenY = event.endCoordinates.screenY;
        const covered = end.current === undefined ? 0 : end.current - screenY;
        move(Math.max(0, covered - floor), event, rise);
      },
    );
    const hide = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      (event: KeyboardEvent) => move(0, event, sink),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [floor, lift]);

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
