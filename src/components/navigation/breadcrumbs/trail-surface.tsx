import { useRef, type ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { movement } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';

/** How long a crumb takes to fade out, and the trail to change its size. */
export const leave = durations.fast;
export const resize = durations.base;

/**
 * The background of the trail. It is drawn apart from the crumbs, so that it can
 * grow ahead of one that comes and wait for one that leaves.
 */
export function TrailSurface({ children }: { children: ReactNode }) {
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const last = useRef<{ width: number; height: number }>(undefined);

  // To a new size: at once to make room, but only once what left is gone to close
  // up. The wait holds under reduced motion, where the size then changes at once.
  const toSize = (size: number, before: number) => {
    const change = withTiming(size, movement('base'));
    return size < before ? withDelay(leave, change, ReduceMotion.Never) : change;
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout;
    const before = last.current;
    last.current = { width: next.width, height: next.height };
    if (!before) {
      width.set(next.width);
      height.set(next.height);
      return;
    }
    if (next.width !== before.width) width.set(toSize(next.width, before.width));
    if (next.height !== before.height) height.set(toSize(next.height, before.height));
  };

  const frame = useAnimatedStyle(() => (height.value ? { height: height.value } : {}));
  const across = useAnimatedStyle(() => ({ width: width.value }));

  return (
    <AnimatedView testID="trail" className="w-full" style={frame}>
      {/* 20px is a pill at one line, and stays concentric with the crumbs on more. */}
      <AnimatedView
        testID="trail-surface"
        aria-hidden
        pointerEvents="none"
        className="absolute inset-y-0 rounded-control-md bg-surface-inset"
        style={[{ start: 0 }, across]}
      />
      {/* It does not shrink to the height set on its parent, so it measures itself. */}
      <View
        testID="trail-crumbs"
        onLayout={onLayout}
        className="max-w-full shrink-0 flex-row flex-wrap items-center gap-1 self-start p-1"
      >
        {children}
      </View>
    </AnimatedView>
  );
}
