import type { ReactNode } from 'react';
import { View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from './animated';
import { renderIcon } from './icon';
import { usePresenceMotion } from './motion';

/**
 * One icon that gives way to another in the same spot. `name` says which one it
 * is; a new name swaps them, and nothing moves the first time.
 */
export function IconSwap({
  name,
  size = 16,
  color,
  children,
}: {
  name: string;
  /** A button passes both on to what it holds. */
  size?: number;
  color?: string;
  children: ReactNode;
}) {
  const motion = usePresenceMotion({ scale: 0.6 });
  return (
    <View style={{ width: size, height: size }}>
      <LayoutAnimationConfig skipEntering>
        <AnimatedView
          key={name}
          entering={motion.entering}
          exiting={motion.exiting}
          className="absolute inset-0 items-center justify-center"
        >
          {color === undefined ? children : renderIcon(children, { size, color })}
        </AnimatedView>
      </LayoutAnimationConfig>
    </View>
  );
}
