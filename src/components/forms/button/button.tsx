import { Children, type ReactNode, type Ref, type ComponentRef } from 'react';
import type { PressableProps, View } from 'react-native';

import { AnimatedPressable, AnimatedText } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { Spinner } from '../../../lib/spinner';
import { useAnnouncement } from '../../../lib/use-announcement';
import { drawRuns } from '../../../lib/plain-text';
import { useColor } from '../../../theme/use-theme';
import { Collapse, Swap } from './button-slot';
import {
  buttonLooks,
  buttonSizes,
  inkClass,
  touchSlop,
  type ButtonSize,
  type ButtonVariant,
} from './button-styles';
import { usePressState } from './use-press-state';
import { cornerProperties, useButtonGroup } from '../button-group/button-group-context';

/** Besides these, takes every prop of React Native's `Pressable`. */
export interface ButtonProps extends Omit<PressableProps, 'children' | 'disabled' | 'style'> {
  /** Merged with the button's classes; a conflicting class wins over the built-in one. */
  className?: string;
  /**
   * `ghost` is accent-coloured; `ghost-neutral` and `ghost-danger` are the same
   * without a fill, in the muted text colour and in the danger colour.
   * @default 'primary'
   */
  variant?: ButtonVariant;
  /**
   * 24, 28, 32, 40 or 48px high. All of them answer to a touch of at least 44px.
   * @default 'sm'
   */
  size?: ButtonSize;
  /** Icon before the label. It takes the size and colour of the label. */
  leadingIcon?: ReactNode;
  /** Icon after the label. */
  trailingIcon?: ReactNode;
  /** @default false */
  disabled?: boolean;
  /**
   * Shows a spinner in place of the left icon and ignores presses. Without a
   * left icon its place opens beside the label, and closes again after.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader announces when loading starts. An empty string says nothing.
   * @default 'Loading'
   */
  loadingLabel?: string;
  style?: PressableProps['style'];
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const boxProperties = ['backgroundColor', 'borderColor', 'boxShadow', 'opacity'];

/** A button with a label. For an icon alone use `IconButton`. */
export function Button({
  className,
  variant: variantProp,
  size: sizeProp,
  leadingIcon,
  trailingIcon,
  disabled: disabledProp = false,
  loading = false,
  loadingLabel = 'Loading',
  children,
  style,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  accessibilityState,
  ...props
}: ButtonProps) {
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  // Expo's types have `hovered` in it and React Native's do not.
  const state = { pressed, hovered };
  const group = useButtonGroup();
  const variant = variantProp ?? group?.variant ?? 'primary';
  const size = sizeProp ?? group?.size ?? 'sm';
  const disabled = disabledProp || (group?.disabled ?? false);
  const inactive = disabled || loading;
  const looks = buttonLooks[variant];
  const look = loading
    ? (looks.loading ?? looks.rest)
    : disabled
      ? looks.disabled
      : pressed
        ? looks.pressed
        : hovered
          ? looks.hover
          : looks.rest;
  const sizing = buttonSizes[size];
  const ink = useColor(look.ink);
  const slop = touchSlop(sizing.height);
  useAnnouncement(loading, loadingLabel);
  // Text put together from several parts, such as `Save {count}`, is one label.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const label = isText ? parts.join('') : '';
  const hasLabel = !isText || label !== '';
  const hasLeft = present(leadingIcon);
  const hasRight = present(trailingIcon);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={{ top: slop, bottom: slop }}
      {...props}
      {...handlers}
      disabled={inactive}
      accessibilityState={{ ...accessibilityState, disabled: inactive, busy: loading }}
      aria-busy={loading}
      aria-disabled={inactive}
      className={cn(
        'max-w-full flex-row items-center justify-center rounded-control-lg web:outline-none',
        sizing.box,
        look.box,
        looks.focus,
        className,
      )}
      style={[
        group?.corners,
        stateTransition(group ? [...boxProperties, ...cornerProperties] : boxProperties, pressed),
        // An animated component takes no function, so it is called here.
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <Collapse
        shown={loading || hasLeft}
        size={sizing.icon}
        gap={hasLabel || hasRight ? sizing.gap : 0}
      >
        <Swap shown={hasLeft && !loading} size={sizing.icon}>
          {renderIcon(leadingIcon, { size: sizing.icon, color: ink })}
        </Swap>
        <Swap shown={loading} size={sizing.icon}>
          <Spinner size={sizing.icon} color={ink} />
        </Swap>
      </Collapse>
      {!isText ? (
        drawRuns(children, (run, key) => (
          <AnimatedText
            key={key}
            className={cn('shrink text-center', sizing.text, inkClass[look.ink])}
            style={[{ includeFontPadding: false }, stateTransition(['color'], pressed)]}
          >
            {run}
          </AnimatedText>
        ))
      ) : hasLabel ? (
        <AnimatedText
          className={cn('shrink text-center', sizing.text, inkClass[look.ink])}
          style={[{ includeFontPadding: false }, stateTransition(['color'], pressed)]}
        >
          {label}
        </AnimatedText>
      ) : null}
      <Collapse
        shown={hasRight}
        size={sizing.icon}
        gap={hasLabel || loading || hasLeft ? sizing.gap : 0}
      >
        <Swap shown={hasRight} size={sizing.icon}>
          {renderIcon(trailingIcon, { size: sizing.icon, color: ink })}
        </Swap>
      </Collapse>
    </AnimatedPressable>
  );
}
