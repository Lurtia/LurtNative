import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { cn } from './cn';
import { moveTransition } from './motion';

/**
 * Eases the height around a text input that grows with its text. The content is
 * held by the bottom edge, so the line being typed stays in sight while the box
 * catches up with it.
 */
export function GrowBox({
  initialHeight,
  className,
  children,
}: {
  /** The height of the content before it is measured. */
  initialHeight: number;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState(initialHeight);
  return (
    <AnimatedView
      className={cn('overflow-hidden', className)}
      style={[{ height }, moveTransition(['height'], 'base', reduced)]}
    >
      <View
        className="absolute inset-x-0 bottom-0"
        onLayout={(event) => {
          const next = event.nativeEvent.layout.height;
          if (next > 0) setHeight(next);
        }}
      >
        {children}
      </View>
    </AnimatedView>
  );
}
