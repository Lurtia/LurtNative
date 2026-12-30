import { Children, useContext, type ReactNode, type Ref, type ComponentRef } from 'react';
import type { PressableProps, View, StyleProp, ViewStyle } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { IconSwap } from '../../../lib/icon-swap';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { drawRuns } from '../../../lib/plain-text';
import { useColor } from '../../../theme/use-theme';
import { touchSlop } from '../button/button-styles';
import { usePressState } from '../button/use-press-state';
import { ToggleGroupContext, type ToggleSize, type ToggleVariant } from './toggle-group-context';

export interface ToggleProps extends Omit<PressableProps, 'children' | 'disabled' | 'style'> {
  style?: StyleProp<ViewStyle>;
  className?: string;
  /** `ghost` has no edge; `outline` always has one. @default 'ghost' */
  variant?: ToggleVariant;
  /** @default 'xs' */
  size?: ToggleSize;
  /** An icon before the label, or alone in a round toggle. */
  icon?: ReactNode;
  pressed?: boolean;
  /** @default false */
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** What it adds to the value of the `ToggleGroup` around it. */
  value?: string;
  /** @default false */
  disabled?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const sizes: Record<
  ToggleSize,
  { box: string; outline: string; text: string; label: string; icon: number; height: number }
> = {
  xs: {
    box: 'min-h-6 min-w-6 px-[5px] py-[3px]',
    outline: 'px-1 py-0.5',
    text: 'text-label-xs',
    label: 'px-1',
    icon: 14,
    height: 24,
  },
  sm: {
    box: 'min-h-8 min-w-8 px-2 py-[7px]',
    outline: 'px-[7px] py-1.5',
    text: 'text-label-sm',
    label: 'px-1',
    icon: 16,
    height: 32,
  },
  md: {
    box: 'min-h-10 min-w-10 px-3 py-[9px]',
    outline: 'px-[11px] py-2',
    text: 'text-label-md',
    label: 'px-1',
    icon: 16,
    height: 40,
  },
  lg: {
    box: 'min-h-12 min-w-12 px-3.5 py-[13px]',
    outline: 'px-[13px] py-3',
    text: 'text-label-lg',
    label: 'px-1.5',
    icon: 20,
    height: 48,
  },
};

const motion = fade('quick', 'fast');

/** A button that stays pressed. Name one without a label with `aria-label`. */
export function Toggle({
  className,
  variant: variantProp,
  size: sizeProp,
  icon,
  pressed: onProp,
  defaultPressed = false,
  onPressedChange,
  value,
  disabled: disabledProp = false,
  children,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  style,
  ...props
}: ToggleProps) {
  const group = useContext(ToggleGroupContext);
  const inGroup = group !== null && value !== undefined;
  const [on, setOn] = useControllableState(
    inGroup ? group.value.includes(value) : onProp,
    defaultPressed,
    (next: boolean) => {
      if (inGroup) group.toggle(value);
      onPressedChange?.(next);
    },
  );
  const variant = variantProp ?? group?.variant ?? 'ghost';
  const size = sizeProp ?? group?.size ?? 'xs';
  const joined = group?.joined ?? false;
  const disabled = disabledProp || (group?.disabled ?? false);
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const active = pressed || hovered;
  const sizing = sizes[size];
  const ink = useColor(disabled ? 'disabled-text' : on ? 'on-accent' : 'text');
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const text = isText ? parts.join('') : '';
  const hasLabel = !isText || text !== '';
  const iconName = (icon as { type?: { displayName?: string } } | undefined)?.type?.displayName;
  const slop = touchSlop(sizing.height);

  const fill = disabled
    ? on
      ? joined
        ? 'bg-row-hover'
        : 'bg-disabled-bg'
      : 'bg-surface-pressed/0'
    : on
      ? pressed
        ? 'bg-accent-pressed'
        : hovered
          ? 'bg-accent-hover'
          : 'bg-accent'
      : active
        ? joined
          ? 'bg-row-hover'
          : pressed
            ? 'bg-surface-pressed'
            : 'bg-surface-hover'
        : 'bg-surface-pressed/0';

  return (
    <AnimatedPressable
      accessibilityRole="togglebutton"
      accessibilityState={{ checked: on, disabled }}
      aria-checked={on}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={{ top: slop, bottom: slop }}
      {...props}
      {...handlers}
      onPress={(event) => {
        setOn(!on);
        onPress?.(event);
      }}
      className={cn(
        'max-w-full flex-row items-center justify-center rounded-control-lg web:outline-none',
        'web:focus-visible:shadow-focus-accent',
        sizing.box,
        variant === 'outline' &&
          cn(
            'border',
            sizing.outline,
            on ? 'border-line-input/0' : disabled ? 'border-line' : 'border-line-input',
          ),
        fill,
        className,
      )}
      style={[stateTransition(['backgroundColor', 'borderColor'], pressed), style]}
    >
      <LayoutAnimationConfig skipEntering>
        {icon ? (
          <AnimatedView
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            entering={motion.entering}
            exiting={motion.exiting}
            layout={layout('quick')}
          >
            <IconSwap name={iconName ?? 'icon'} size={sizing.icon}>
              {renderIcon(icon, { size: sizing.icon, color: ink })}
            </IconSwap>
          </AnimatedView>
        ) : null}
        {!isText ? (
          drawRuns(children, (run, key) => (
            <AnimatedText
              key={key}
              layout={layout('quick')}
              className={cn(
                'shrink text-center',
                sizing.text,
                sizing.label,
                disabled ? 'text-disabled-text' : on ? 'text-on-accent' : 'text-text',
              )}
              style={[{ includeFontPadding: false }, stateTransition(['color'], pressed)]}
            >
              {run}
            </AnimatedText>
          ))
        ) : hasLabel ? (
          <AnimatedText
            key={text}
            entering={motion.entering}
            exiting={motion.exiting}
            layout={layout('quick')}
            className={cn(
              'shrink text-center',
              sizing.text,
              (icon || text.length > 2) && sizing.label,
              disabled ? 'text-disabled-text' : on ? 'text-on-accent' : 'text-text',
            )}
            style={[{ includeFontPadding: false }, stateTransition(['color'], pressed)]}
          >
            {text}
          </AnimatedText>
        ) : null}
      </LayoutAnimationConfig>
    </AnimatedPressable>
  );
}
