import type { ComponentRef, Ref } from 'react';
import { View, type ViewProps } from 'react-native';
import { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';

export type SkeletonShape = 'text' | 'title' | 'circle' | 'button' | 'block';

// The lines and blocks give way in a narrow row; a circle and a button keep their size.
const shapes: Record<SkeletonShape, string> = {
  text: 'h-3 w-full min-w-0 max-w-full rounded-control',
  title: 'h-5 w-40 min-w-0 max-w-full rounded-control',
  circle: 'size-12 shrink-0 rounded-full',
  button: 'h-10 w-24 max-w-full shrink-0 rounded-control',
  block: 'h-28 w-full min-w-0 max-w-full rounded-xl',
};

// The pulse of the web library: down to half and back every two seconds.
const pulse = {
  animationName: { '50%': { opacity: 0.5 } },
  animationDuration: '2s',
  animationIterationCount: 'infinite',
  animationTimingFunction: cubicBezier(0.4, 0, 0.6, 1),
} as const;

export interface SkeletonProps extends Omit<ViewProps, 'children'> {
  /** @default 'text' */
  shape?: SkeletonShape;
  /** Changes the size, such as `w-3/4`. */
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The outline of content that is still loading. Under reduced motion it does not
 * pulse.
 *
 * It is hidden from screen readers and appears and leaves at once: use
 * `SkeletonContent` to announce the loading and to fade to the content.
 */
export function Skeleton({ shape = 'text', className, style, ...props }: SkeletonProps) {
  const reduced = useReducedMotion();
  const Box = reduced ? View : AnimatedView;
  return (
    <Box
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      {...props}
      className={cn('bg-row-hover', shapes[shape], className)}
      style={reduced ? style : [pulse as object, style]}
    />
  );
}
