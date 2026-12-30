import type { ReactElement, ComponentRef, Ref } from 'react';
import type { ViewProps, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition } from '../../../lib/motion';
import { renderWith } from '../../../lib/render';

/** The Figma "Size" of a container. */
export type ContainerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

// The widest it gets, side padding included.
const sizes: Record<ContainerSize, { maxWidth: number; paddingHorizontal: number }> = {
  xs: { maxWidth: 480, paddingHorizontal: 16 },
  sm: { maxWidth: 640, paddingHorizontal: 16 },
  md: { maxWidth: 768, paddingHorizontal: 24 },
  lg: { maxWidth: 960, paddingHorizontal: 24 },
  xl: { maxWidth: 1200, paddingHorizontal: 24 },
  '2xl': { maxWidth: 1440, paddingHorizontal: 24 },
};

export interface ContainerProps extends ViewProps {
  className?: string;
  /**
   * The widest the container gets: 480, 640, 768, 960, 1200 or 1440 points. A
   * new value eases into place. @default 'xs'
   */
  size?: ContainerSize;
  /** Another element to draw the container as. */
  render?: ReactElement;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** Keeps a page to a readable width, centred. */
export function Container({ size = 'xs', className, style, render, ...props }: ContainerProps) {
  const reduced = useReducedMotion();
  const own = {
    ...props,
    className: cn('w-full min-w-0 self-center', className),
    style: [
      sizes[size],
      moveTransition(['maxWidth', 'paddingLeft', 'paddingRight'], 'base', reduced),
      style,
    ],
  };
  return render ? renderWith(render, own) : <AnimatedView {...own} />;
}
