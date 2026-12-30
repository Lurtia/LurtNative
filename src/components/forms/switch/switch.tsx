import { type Ref, type ComponentRef } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePressState } from '../button/use-press-state';
import { choiceAria, ChoiceText, type ChoiceTextProps } from '../choice/choice-text';

/** The Figma sizes: a 16, 20 or 24px high track. */
export type SwitchSize = 'sm' | 'md' | 'lg';

// The thumb's size, how far it travels and how much it stretches while pressed.
const sizes = {
  sm: { track: 'h-4 w-7', thumb: 12, travel: 12, stretch: 3 },
  md: { track: 'h-5 w-9', thumb: 16, travel: 16, stretch: 4 },
  lg: { track: 'h-6 w-11', thumb: 20, travel: 20, stretch: 5 },
};

/** Besides these, takes the props of React Native's `Pressable`; they go on the row. */
export interface SwitchProps
  extends Omit<PressableProps, 'children' | 'disabled' | 'onKeyDown' | 'onKeyUp'>, ChoiceTextProps {
  className?: string;
  /** @default 'sm' */
  size?: SwitchSize;
  checked?: boolean;
  /** @default false */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
}

function Thumb({
  size,
  checked,
  disabled,
  pressed,
}: {
  size: SwitchSize;
  checked: boolean;
  disabled: boolean;
  pressed: boolean;
}) {
  const reduced = useReducedMotion();
  const { thumb, travel, stretch } = sizes[size];
  const knob = disabled ? 'bg-disabled-text' : 'bg-knob';
  const disc = { width: thumb, height: thumb };

  // Without motion nothing slides: the thumb fades out at one end while a second
  // disc fades in at the other.
  if (reduced) {
    return (
      <>
        {[false, true].map((end) => (
          <AnimatedView
            key={String(end)}
            className={cn('rounded-full', knob, end && 'absolute top-0.5')}
            style={[
              disc,
              end && { start: 2 + travel },
              { opacity: checked === end ? 1 : 0 },
              stateTransition(['opacity', 'backgroundColor']),
            ]}
          />
        ))}
      </>
    );
  }

  // While it is pressed it stretches into a pill toward the other side.
  const grow = pressed && !disabled ? stretch : 0;
  return (
    <AnimatedView
      testID="switch-thumb"
      className={cn('rounded-full', knob)}
      style={[
        disc,
        { width: thumb + grow, marginStart: checked ? travel - grow : 0 },
        moveTransition(['marginStart', 'width', 'backgroundColor'], 'base', false),
      ]}
    />
  );
}

/** Turns a setting on or off at once. */
export function Switch({
  className,
  size = 'sm',
  label,
  description,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  disabled = false,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  accessibilityHint,
  ...props
}: SwitchProps) {
  const [checked, setChecked] = useControllableState(checkedProp, defaultChecked, onCheckedChange);
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const hasText = present(label) || present(description);
  const active = pressed || hovered;

  return (
    <Pressable
      role="switch"
      aria-disabled={disabled}
      hitSlop={hasText ? undefined : 14}
      {...props}
      {...handlers}
      {...choiceAria({ label, description }, { 'aria-label': ariaLabel, accessibilityHint })}
      aria-checked={checked}
      accessibilityState={{ checked, disabled }}
      onPress={(event) => {
        setChecked(!checked);
        onPress?.(event);
      }}
      disabled={disabled}
      className={cn(
        'flex-row items-center gap-2.5 self-start rounded-control web:outline-none',
        'web:focus-visible:shadow-focus-accent',
        hasText && 'min-h-11 max-w-full web:pointer-fine:min-h-0',
        className,
      )}
    >
      <AnimatedView
        className={cn(
          'flex-row items-center rounded-full p-0.5',
          sizes[size].track,
          disabled
            ? 'bg-disabled-bg'
            : checked
              ? active
                ? 'bg-accent-hover'
                : 'bg-accent'
              : active
                ? 'bg-text-muted'
                : 'bg-line-input',
        )}
        style={stateTransition(['backgroundColor'], pressed)}
      >
        <Thumb size={size} checked={checked} disabled={disabled} pressed={pressed} />
      </AnimatedView>
      <ChoiceText label={label} description={description} disabled={disabled} />
    </Pressable>
  );
}
