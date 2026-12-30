import { type ReactElement, type Ref, type ComponentRef } from 'react';
import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { renderWith } from '../../../lib/render';
import { textVariants } from './text-variants';

/** The Figma "Size" of a text. */
export type TextSize = 'xl' | 'lg' | 'md' | 'sm' | 'xs' | '2xs';

/** The Figma "Weight" of a text. */
export type TextWeight = 'regular' | 'medium' | 'semibold';

/** The Figma "Tone" of a text. */
export type TextTone =
  'default' | 'muted' | 'subtle' | 'accent' | 'success' | 'warning' | 'danger' | 'disabled';

/** Besides these, takes every prop of React Native's `Text`. */
export interface TextProps extends NativeTextProps {
  /**
   * Merged last: a class here wins over the text's own, such as
   * `text-overline-md` for a style the sizes do not have.
   */
  className?: string;
  /** @default 'xl' */
  size?: TextSize;
  /** @default 'regular' */
  weight?: TextWeight;
  /**
   * The colour. It is not announced: let the words say what a success or danger
   * tone shows. `disabled` is for the text of something that is disabled.
   * @default 'default'
   */
  tone?: TextTone;
  /** Another text element that takes this one's props, such as `<Animated.Text />`. */
  render?: ReactElement;
  ref?: Ref<ComponentRef<typeof NativeText>>;
}

// Android pads every line of its own, which puts text below the middle.
const reset = { includeFontPadding: false } as const;

/** Running text. */
export function Text({
  className,
  size = 'xl',
  weight = 'regular',
  tone = 'default',
  render,
  style,
  ...props
}: TextProps) {
  const own = {
    ...props,
    className: cn(textVariants({ size, weight, tone }), className),
    style: [reset, style],
  };
  return render ? renderWith(render, own) : <NativeText {...own} />;
}
