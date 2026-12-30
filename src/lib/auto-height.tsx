import { useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { moveTransition } from './motion';

// Clips like `hidden`, but the layout does not offer the content only the height
// set here, from which it could never grow. A browser would draw scrollbars.
const clip = { overflow: Platform.OS === 'web' ? 'hidden' : 'scroll' } as const;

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
      {/* It does not shrink to the height set on its parent, so it measures itself. */}
      <View className="shrink-0" onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
        {children}
      </View>
    </AnimatedView>
  );
}
