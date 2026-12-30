import { useContext, type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { fade, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { Text } from '../../typography/text';
import { usePressState } from '../button/use-press-state';
import { CheckboxBox } from '../checkbox/checkbox-box';
import type { CheckboxProps } from '../checkbox/checkbox';
import { choiceAria, ChoiceText } from '../choice/choice-text';
import { CheckboxGroupContext, groupChoice, useLockedValue } from './checkbox-group-context';

export interface CheckboxTileProps extends Omit<CheckboxProps, 'size' | 'label' | 'parent'> {
  label: ReactNode;
  /** A short note at the end of the row, such as a price. */
  meta?: ReactNode;
}

const motion = fade('quick', 'fast');

/** A checkbox as a whole row that can be pressed, in a `CheckboxGroup` of `tiles`. */
export function CheckboxTile({
  className,
  label,
  description,
  meta,
  value,
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  indeterminate: indeterminateProp = false,
  disabled: disabledProp = false,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  accessibilityHint,
  style,
  ...props
}: CheckboxTileProps) {
  const group = useContext(CheckboxGroupContext);
  const choice = group ? groupChoice(group, { value, parent: false }) : null;
  useLockedValue(group, value, disabledProp);
  const [checked, setChecked] = useControllableState(
    choice ? choice.checked : checkedProp,
    defaultChecked,
    (next: boolean) => {
      choice?.toggle();
      onCheckedChange?.(next);
    },
  );
  const disabled = disabledProp || (group?.disabled ?? false);
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const note = typeof meta === 'string' ? meta : undefined;
  const aria = choiceAria({ label, description }, { 'aria-label': ariaLabel, accessibilityHint });

  // A variable, as the state has `hovered` only where the types of the web are loaded.
  const state = { pressed, hovered };
  return (
    <AnimatedPressable
      {...props}
      {...handlers}
      {...aria}
      accessibilityRole="checkbox"
      disabled={disabled}
      onPress={(event) => {
        setChecked(indeterminateProp ? true : !checked);
        onPress?.(event);
      }}
      accessibilityHint={[aria.accessibilityHint, note].filter(Boolean).join('. ') || undefined}
      aria-checked={indeterminateProp ? 'mixed' : checked}
      accessibilityState={{ checked: indeterminateProp ? 'mixed' : checked, disabled }}
      className={cn(
        'w-full rounded-xs web:outline-none web:focus-visible:shadow-focus-accent',
        disabled
          ? 'bg-row'
          : checked
            ? pressed || hovered
              ? 'bg-accent-soft-hover'
              : 'bg-accent-soft'
            : pressed || hovered
              ? 'bg-row-hover'
              : 'bg-row',
        className,
      )}
      style={[
        stateTransition(['backgroundColor'], pressed),
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <AutoHeight>
        <View className="flex-row items-center gap-2.5 px-4 py-3">
          <CheckboxBox
            size="md"
            checked={checked}
            indeterminate={indeterminateProp}
            disabled={disabled}
            active={pressed || hovered}
            invalid={group?.invalid ?? false}
          />
          <View className="min-w-0 flex-1">
            <ChoiceText label={label} description={description} disabled={disabled} />
          </View>
          {present(meta) ? (
            <AnimatedView
              key={note ?? 'node'}
              entering={motion.entering}
              exiting={motion.exiting}
              className="max-w-2/5 ps-0.5"
            >
              <Text
                size="sm"
                tone={disabled ? 'disabled' : 'muted'}
                className="text-end text-label-sm"
              >
                {meta}
              </Text>
            </AnimatedView>
          ) : null}
        </View>
      </AutoHeight>
    </AnimatedPressable>
  );
}
