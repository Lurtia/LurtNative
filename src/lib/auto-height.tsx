import { useState, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { clip } from './clip';
import { moveTransition } from './motion';

/**
 * Follows the height of its content with a transition, so a message that
 * appears, wraps or leaves does not make the screen below it jump.
 */
export function AutoHeight({
  children,
  hitSlop,
}: {
  children: ReactNode;
  /** For what is pressed within and reaches past it: the box cuts touches as it cuts content. */
  hitSlop?: ViewProps['hitSlop'];
}) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState<number>();
  const measured = height !== undefined;

  return (
    <AnimatedView
      hitSlop={hitSlop}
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
