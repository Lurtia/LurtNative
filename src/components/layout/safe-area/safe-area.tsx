import { type ComponentRef, type Ref } from 'react';
import type { ViewProps, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition } from '../../../lib/motion';

export type SafeAreaEdge = 'top' | 'bottom' | 'left' | 'right';

export interface SafeAreaProps extends ViewProps {
  className?: string;
  /**
   * The screen edges to keep clear of the notch, the status bar and the home
   * indicator. @default all four
   */
  edges?: readonly SafeAreaEdge[];
  ref?: Ref<ComponentRef<typeof View>>;
}

const every: readonly SafeAreaEdge[] = ['top', 'bottom', 'left', 'right'];

/** Keeps its content inside the safe area of the screen. */
export function SafeArea({ edges = every, className, style, ...props }: SafeAreaProps) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const inset = (edge: SafeAreaEdge) => (edges.includes(edge) ? insets[edge] : 0);

  return (
    <AnimatedView
      {...props}
      className={cn('flex-1', className)}
      style={[
        {
          paddingTop: inset('top'),
          paddingBottom: inset('bottom'),
          paddingLeft: inset('left'),
          paddingRight: inset('right'),
        },
        moveTransition(
          ['paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight'],
          'base',
          reduced,
        ),
        style,
      ]}
    />
  );
}
