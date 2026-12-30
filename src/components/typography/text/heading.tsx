import { type ReactElement, type Ref, type ComponentRef } from 'react';
import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { renderWith } from '../../../lib/render';
import { headingVariants } from './text-variants';

/** The Figma "Level" of a heading: its look, not its rank in the screen. */
export type HeadingLevel =
  | 'display-2xl'
  | 'display-xl'
  | 'display-lg'
  | 'display-md'
  | 'display-sm'
  | 'display-xs'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6';

/** Besides these, takes every prop of React Native's `Text`. */
export interface HeadingProps extends NativeTextProps {
  /** Merged last: a class here wins over the heading's own. */
  className?: string;
  /**
   * The Figma "Level" property: the text style.
   * @default 'display-2xl'
   */
  level?: HeadingLevel;
  /** Another text element that takes this one's props. */
  render?: ReactElement;
  ref?: Ref<ComponentRef<typeof NativeText>>;
}

const reset = { includeFontPadding: false } as const;

/** A title in one of the display or heading text styles, a header to a screen reader. */
export function Heading({
  className,
  level = 'display-2xl',
  render,
  style,
  ...props
}: HeadingProps) {
  const own = {
    accessibilityRole: 'header' as const,
    ...props,
    className: cn(headingVariants({ level }), className),
    style: [reset, style],
  };
  return render ? renderWith(render, own) : <NativeText {...own} />;
}
