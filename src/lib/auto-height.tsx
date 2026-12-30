import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { clip } from './clip';
import { moveTransition } from './motion';

/**
 * Follows the height of its content with a transition, so a message that
 * appears, wraps or leaves does not make the screen below it jump.
 */
export function AutoHeight({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState<number>();
  const measured = height !== undefined;

  return (
    <AnimatedView
      className="w-full"
      style={[clip, measured && [{ height }, moveTransition(['height'], 'base', reduced)]]}
    >
      {/*
        Out of the flow once measured: in it, Yoga lays nested views out within the
        height of the parent, and a parent at 0 would keep them at 0.
      */}
      <View
        className={measured ? 'absolute inset-x-0 top-0' : undefined}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </AnimatedView>
  );
}
