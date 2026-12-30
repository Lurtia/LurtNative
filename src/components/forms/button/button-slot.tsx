import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { timing } from '../../../lib/motion';

/**
 * A value that runs from 0 to 1 as something comes and back as it goes, and
 * whether to keep drawing it. What is there from the start does not animate.
 */
function usePresence(shown: boolean) {
  const progress = useSharedValue(shown ? 1 : 0);
  const [mounted, setMounted] = useState(shown);
  if (shown && !mounted) setMounted(true);

  useEffect(() => {
    progress.value = withTiming(shown ? 1 : 0, timing('quick'), (finished) => {
      if (finished && !shown) scheduleOnRN(setMounted, false);
    });
  }, [shown, progress]);

  return { progress, mounted: shown || mounted };
}

interface SlotProps {
  shown: boolean;
  /** The width and height of the icon. */
  size: number;
  children: ReactNode;
}

/**
 * The place of an icon joining or leaving the row of a button: its width and the
 * gap beside it open and close, so the label moves over and the button resizes
 * with it. The `motion-collapse-x` of the web library; under reduced motion it
 * keeps its width and only fades.
 */
export function Collapse({ gap, ...props }: SlotProps & { gap: number }) {
  const { progress, mounted } = usePresence(props.shown);
  // Mounted apart, so that the style starts from where the value is now.
  return mounted ? <CollapseView progress={progress} gap={gap} {...props} /> : null;
}

function CollapseView({
  progress,
  size,
  gap,
  children,
}: SlotProps & { gap: number; progress: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const room = reduced ? 1 : progress.value;
    return { opacity: progress.value, width: room * size, marginEnd: (room - 1) * gap };
  });

  return (
    <Animated.View style={[styles.clip, { height: size }, style]} testID="button-slot">
      {children}
    </Animated.View>
  );
}

/**
 * One of the things stacked in an icon's place, which fades and grows in and out
 * again: the `motion-swap` of the web library.
 */
export function Swap({ shown, size, children }: SlotProps) {
  const { progress, mounted } = usePresence(shown);
  // While it leaves, what was there last: the parent may have cleared it.
  const [last, setLast] = useState(children);
  if (shown && last !== children) setLast(children);

  return mounted ? (
    <SwapView progress={progress} size={size}>
      {shown ? children : last}
    </SwapView>
  ) : null;
}

function SwapView({
  progress,
  size,
  children,
}: Omit<SlotProps, 'shown'> & { progress: SharedValue<number> }) {
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: reduced ? 1 : 0.6 + 0.4 * progress.value }],
  }));

  return (
    <Animated.View style={[styles.layer, { width: size, height: size }, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  layer: { position: 'absolute', top: 0, start: 0, alignItems: 'center', justifyContent: 'center' },
});
