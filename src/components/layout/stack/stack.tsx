import type { ReactElement, ReactNode, ComponentRef, Ref } from 'react';
import type { ViewProps, View } from 'react-native';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout, moveTransition } from '../../../lib/motion';
import { renderWith } from '../../../lib/render';

/** The Figma "Direction" of a stack. */
export type StackOrientation = 'vertical' | 'horizontal';
/** The Figma "Gap" of a stack, in points. */
export type StackGap = 4 | 8 | 12 | 16 | 24 | 32;
/** Where the items sit across the direction of the stack. */
export type StackAlign = 'start' | 'center' | 'end' | 'stretch';
/** How the items are spread along the direction of the stack. */
export type StackJustify = 'start' | 'center' | 'between';

export interface StackProps extends ViewProps {
  className?: string;
  /** `horizontal` follows the reading direction. @default 'vertical' */
  orientation?: StackOrientation;
  /** The space between two items. A new value eases into place. @default 4 */
  gap?: StackGap;
  /** @default 'stretch' when vertical, 'start' when horizontal */
  align?: StackAlign;
  /** @default 'start' */
  justify?: StackJustify;
  /**
   * Lets a horizontal stack continue on the next line when its items do not
   * fit, so that nothing leaves a narrow screen. @default true
   */
  wrap?: boolean;
  /** Another element to draw the stack as, such as a `ScrollView`'s content. */
  render?: ReactElement;
  ref?: Ref<ComponentRef<typeof View>>;
}

const alignments: Record<StackAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const justifications: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  between: 'justify-between',
};

/** Places items in one direction with an even gap. */
export function Stack({
  orientation = 'vertical',
  gap = 4,
  align = orientation === 'vertical' ? 'stretch' : 'start',
  justify = 'start',
  wrap = true,
  className,
  style,
  render,
  children,
  ...props
}: StackProps) {
  const reduced = useReducedMotion();
  const horizontal = orientation === 'horizontal';
  const own = {
    ...props,
    className: cn(
      'min-w-0',
      horizontal ? 'flex-row' : 'flex-col',
      horizontal && wrap && 'flex-wrap',
      alignments[align],
      justifications[justify],
      className,
    ),
    style: [{ gap }, moveTransition(['gap'], 'base', reduced), style],
    // What is there from the start does not fade in.
    children: <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>,
  };
  return render ? renderWith(render, own) : <AnimatedView {...own} />;
}

export interface StackItemProps extends ViewProps {
  className?: string;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * An item of a `Stack` that comes and goes: it fades, and moves over when its
 * neighbours do. Give it a `key` that stays with what it holds.
 */
export function StackItem(props: StackItemProps) {
  return <AnimatedView {...fade()} layout={layout()} {...props} />;
}
