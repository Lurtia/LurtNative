import { useContext, type Ref, type ComponentRef } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';

import { cn } from '../../../lib/cn';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePressState } from '../button/use-press-state';
import {
  CheckboxGroupContext,
  groupChoice,
  useLockedValue,
} from '../checkbox-group/checkbox-group-context';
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
  /** What it adds to the value of the `CheckboxGroup` around it. */
  value?: string;
  /**
   * Stands for all of the group's `allValues`: it shows whether all, some or
   * none are picked, and picks or drops them all.
   * @default false
   */
  parent?: boolean;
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
  indeterminate: indeterminateProp = false,
  disabled: disabledProp = false,
  value,
  parent = false,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  accessibilityHint,
  ...props
}: CheckboxProps) {
  const group = useContext(CheckboxGroupContext);
  const choice = group ? groupChoice(group, { value, parent }) : null;
  useLockedValue(group, parent ? undefined : value, disabledProp);
  const [checked, setChecked] = useControllableState(
    choice ? choice.checked : checkedProp,
    defaultChecked,
    (next: boolean) => {
      choice?.toggle();
      onCheckedChange?.(next);
    },
  );
  const indeterminate = choice?.indeterminate || indeterminateProp;
  const disabled = disabledProp || (group?.disabled ?? false);
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const hasText = present(label) || present(description);

  return (
    <Pressable
      role="checkbox"
      aria-disabled={disabled}
      // A box on its own has its room around it.
      hitSlop={hasText ? undefined : 14}
      {...props}
      {...handlers}
      {...choiceAria({ label, description }, { 'aria-label': ariaLabel, accessibilityHint })}
      onPress={(event) => {
        // A press on the dash checks it.
        setChecked(indeterminate || !checked);
        onPress?.(event);
      }}
      disabled={disabled}
      aria-checked={indeterminate ? 'mixed' : checked}
      accessibilityState={{ checked: indeterminate ? 'mixed' : checked, disabled }}
      className={cn(
        'flex-row items-center gap-2.5 self-start rounded-xs web:outline-none',
        'web:focus-visible:shadow-focus-accent',
        hasText && 'min-h-11 max-w-full web:pointer-fine:min-h-0',
        group?.layout === 'nested' && !parent && 'ms-7.5',
        className,
      )}
    >
      <CheckboxBox
        size={size}
        checked={checked}
        indeterminate={indeterminate}
        disabled={disabled}
        active={pressed || hovered}
        invalid={group?.invalid ?? false}
      />
      <ChoiceText label={label} description={description} disabled={disabled} />
    </Pressable>
  );
}
