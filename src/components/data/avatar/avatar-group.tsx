import { Children, isValidElement, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { layout, usePresenceMotion } from '../../../lib/motion';
import { AvatarGroupContext } from './avatar-group-context';
import type { AvatarSize } from './avatar-variants';

export interface AvatarGroupProps extends ViewProps {
  className?: string;
  /** The size of every avatar that does not set its own. @default 'md' */
  size?: AvatarSize;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * Overlapping avatars in one row, which does not wrap. Give each a `key`: they
 * are animated in and out. End a long list with how many more there are:
 * `<Avatar initials="+5" alt="5 more" />`. Name the group with `aria-label`.
 */
export function AvatarGroup({ size = 'md', className, children, ...props }: AvatarGroupProps) {
  const motion = usePresenceMotion({ scale: 0.6, enter: 'base', exit: 'fast' });
  return (
    <AvatarGroupContext value={{ size }}>
      {/* The 8px before the first makes up for the 8px each one is pulled back. */}
      <View role="group" {...props} className={cn('flex-row items-center ps-2', className)}>
        <LayoutAnimationConfig skipEntering>
          {Children.toArray(children)
            .filter(isValidElement)
            .map((child) => (
              <AnimatedView
                key={child.key}
                entering={motion.entering}
                exiting={motion.exiting}
                layout={layout('base')}
                className="-ms-2"
              >
                {child}
              </AnimatedView>
            ))}
        </LayoutAnimationConfig>
      </View>
    </AvatarGroupContext>
  );
}
