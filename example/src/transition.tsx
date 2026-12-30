import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

// A fade is what reduced motion leaves, so it always runs.
const entering = FadeIn.duration(180).delay(120).reduceMotion(ReduceMotion.Never);
const exiting = FadeOut.duration(120).reduceMotion(ReduceMotion.Never);

/** One screen at a time: a new `name` fades the old one out, then itself in. */
export function Transition({ name, children }: { name: string; children: ReactNode }) {
  return (
    <View className="flex-1">
      <Animated.View
        key={name}
        entering={entering}
        exiting={exiting}
        style={StyleSheet.absoluteFill}
      >
        {children}
      </Animated.View>
    </View>
  );
}
