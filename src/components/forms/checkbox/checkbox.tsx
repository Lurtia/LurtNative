import * as CheckboxPrimitive from '@rn-primitives/checkbox';
import { type Ref, type ComponentRef } from 'react';
import type { PressableProps, View } from 'react-native';

import { cn } from '../../../lib/cn';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePressState } from '../button/use-press-state';
import { choiceAria, ChoiceText, type ChoiceTextProps } from '../choice/choice-text';
import { CheckboxBox, type CheckboxSize } from './checkbox-box';

/** Besides these, takes the props of React Native's `Pressable`; they go on the row. */
export interface CheckboxProps
  extends Omit<PressableProps, 'children' | 'disabled' | 'onKeyDown' | 'onKeyUp'>, ChoiceTextProps {
  className?: string;
  /**
   * The box: 16px or 20px.
   * @default 'sm'
   */
  size?: CheckboxSize;
  checked?: boolean;
  /** @default false */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /**
   * Shows the dash of a choice that is partly on. A press checks it.
   * @default false
   */
  indeterminate?: boolean;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** On, off or `indeterminate`, with an optional label and description that toggle it. */
export function Checkbox({
  className,
  size = 'sm',
  label,
  description,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  indeterminate = false,
  disabled = false,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  accessibilityHint,
  ...props
}: CheckboxProps) {
  const [checked, setChecked] = useControllableState(checkedProp, defaultChecked, onCheckedChange);
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const hasText = present(label) || present(description);

  return (
    <CheckboxPrimitive.Root
      // A box on its own has its room around it.
      hitSlop={hasText ? undefined : 14}
      {...props}
      {...handlers}
      {...choiceAria({ label, description }, { 'aria-label': ariaLabel, accessibilityHint })}
      checked={indeterminate ? false : checked}
      onCheckedChange={setChecked}
      disabled={disabled}
      aria-checked={indeterminate ? 'mixed' : checked}
      accessibilityState={{ checked: indeterminate ? 'mixed' : checked, disabled }}
      className={cn(
        'flex-row items-center gap-2.5 self-start rounded-xs web:outline-none',
        'web:focus-visible:shadow-focus-accent',
        hasText && 'min-h-11 max-w-full web:pointer-fine:min-h-0',
        className,
      )}
    >
      <CheckboxBox
        size={size}
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        active={pressed || hovered}
      />
      <ChoiceText label={label} description={description} disabled={disabled} />
    </CheckboxPrimitive.Root>
  );
}
