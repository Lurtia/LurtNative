import { type ComponentRef, type Ref } from 'react';
import type { View, ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { keepsOwnLook } from '../../../lib/icon';
import { stateTransition } from '../../../lib/motion';

export interface ColorDotProps extends Omit<ViewProps, 'children'> {
  /** Any colour, such as `'#7c3aed'`. @default the subtle text colour */
  color?: string | undefined;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * A small round mark of a colour, such as that of a label or a status, next to
 * its name. It is hidden from screen readers, since the name says it; where it
 * stands alone, name it with `aria-label`.
 */
export function ColorDot({
  className,
  color,
  style,
  'aria-label': ariaLabel,
  ...props
}: ColorDotProps) {
  const named = Boolean(ariaLabel);
  return (
    <AnimatedView
      accessible={named}
      accessibilityRole={named ? 'image' : undefined}
      aria-label={ariaLabel}
      aria-hidden={!named}
      accessibilityElementsHidden={!named}
      importantForAccessibility={named ? 'yes' : 'no-hide-descendants'}
      {...props}
      className={cn('size-2.5 shrink-0 rounded-full bg-text-subtle', className)}
      style={[
        color ? { backgroundColor: color } : null,
        stateTransition(['backgroundColor']),
        style,
      ]}
    />
  );
}

keepsOwnLook(ColorDot);
