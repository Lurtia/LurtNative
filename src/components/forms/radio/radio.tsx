import { useContext, type Ref, type ComponentRef } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { usePressState } from '../button/use-press-state';
import { choiceAria, ChoiceText, type ChoiceTextProps } from '../choice/choice-text';
import { RadioGroupContext } from './radio-group';

/** The circle: 16px or 20px. */
export type RadioSize = 'sm' | 'md';

export interface RadioProps
  extends Omit<PressableProps, 'children' | 'disabled'>, ChoiceTextProps {
  className?: string;
  /** What the `RadioGroup` around it holds while this one is picked. */
  value: string;
  /** @default 'sm' */
  size?: RadioSize;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
}

const sizes: Record<RadioSize, { box: string; dot: number }> = {
  sm: { box: 'size-4', dot: 6.4 },
  md: { box: 'size-5', dot: 8 },
};

/** One choice of a `RadioGroup`, with an optional label and description. */
export function Radio({
  className,
  value,
  size = 'sm',
  label,
  description,
  disabled: disabledProp = false,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  accessibilityHint,
  ...props
}: RadioProps) {
  const group = useContext(RadioGroupContext);
  const checked = group?.value === value;
  const disabled = disabledProp || (group?.disabled ?? false);
  const invalid = group?.invalid ?? false;
  const reduced = useReducedMotion();
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const hasText = present(label) || present(description);
  const active = pressed || hovered;
  const { box, dot } = sizes[size];

  return (
    <Pressable
      // A circle on its own has its room around it.
      hitSlop={hasText ? undefined : 14}
      {...props}
      {...handlers}
      {...choiceAria({ label, description }, { 'aria-label': ariaLabel, accessibilityHint })}
      accessibilityRole="radio"
      accessibilityState={{ checked, disabled }}
      aria-checked={checked}
      disabled={disabled}
      onPress={(event) => {
        if (!checked) group?.onValueChange(value);
        onPress?.(event);
      }}
      className={cn(
        'flex-row items-center gap-2.5 self-start rounded-control web:outline-none',
        'web:focus-visible:shadow-focus-accent',
        hasText && 'min-h-11 max-w-full web:pointer-fine:min-h-0',
        className,
      )}
    >
      <AnimatedView
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        className={cn(
          'items-center justify-center rounded-full border-[1.5px]',
          box,
          disabled
            ? cn('bg-disabled-bg', checked ? 'border-disabled-bg' : 'border-line')
            : checked
              ? active
                ? 'border-accent-hover bg-accent-hover'
                : 'border-accent bg-accent'
              : cn(
                  invalid ? 'border-danger' : 'border-line-input',
                  active ? 'bg-surface-hover' : 'bg-surface',
                ),
        )}
        style={stateTransition(['backgroundColor', 'borderColor'], pressed)}
      >
        <AnimatedView
          className={cn('rounded-full', disabled ? 'bg-disabled-text' : 'bg-on-accent')}
          style={[
            {
              width: dot,
              height: dot,
              opacity: checked ? 1 : 0,
              transform: [{ scale: checked || reduced ? 1 : 0.4 }],
            },
            moveTransition(['opacity', 'transform', 'backgroundColor'], 'quick', false),
          ]}
        />
      </AnimatedView>
      <ChoiceText label={label} description={description} disabled={disabled} />
    </Pressable>
  );
}
