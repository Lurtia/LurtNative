import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { stateTransition } from '../../../lib/motion';
import { Spinner } from '../../../lib/spinner';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useColor } from '../../../theme/use-theme';
import type { ButtonProps } from './button';
import { Swap } from './button-slot';
import { buttonLooks, buttonSizes, touchSlop } from './button-styles';
import { usePressState } from './use-press-state';
import { cornerProperties, useButtonGroup } from '../button-group/button-group-context';

const squares = { '2xs': 'size-6', xs: 'size-7', sm: 'size-8', md: 'size-10', lg: 'size-12' };

export interface IconButtonProps extends Omit<ButtonProps, 'leftIcon' | 'rightIcon' | 'children'> {
  /** The name of the button: it has no text of its own. */
  'aria-label': string;
  /** The icon. It takes the size and colour of the button. */
  children: ReactNode;
}

const boxProperties = ['backgroundColor', 'borderColor', 'boxShadow', 'opacity'];

/** A square button that holds one icon. */
export function IconButton({
  className,
  variant: variantProp,
  size: sizeProp,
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
}: IconButtonProps) {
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
  useAnnouncement(loading, loadingLabel);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={touchSlop(sizing.height)}
      {...props}
      {...handlers}
      disabled={inactive}
      accessibilityState={{ ...accessibilityState, disabled: inactive, busy: loading }}
      aria-busy={loading}
      aria-disabled={inactive}
      className={cn(
        'items-center justify-center rounded-control web:outline-none',
        squares[size],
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
      <View style={{ width: sizing.icon, height: sizing.icon }}>
        <Swap shown={!loading} size={sizing.icon}>
          {renderIcon(children, { size: sizing.icon, color: ink })}
        </Swap>
        <Swap shown={loading} size={sizing.icon}>
          <Spinner size={sizing.icon} color={ink} />
        </Swap>
      </View>
    </AnimatedPressable>
  );
}
