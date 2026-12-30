import { createContext, type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useFieldControl } from '../field/field-context';

export const RadioGroupContext = createContext<{
  value: string | null;
  onValueChange: (value: string) => void;
  disabled: boolean;
  invalid: boolean;
} | null>(null);

export interface RadioGroupProps extends ViewProps {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** The value of the picked radio. */
  value?: string | null;
  /** @default null */
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** @default false */
  disabled?: boolean;
}

/** Radios of which one can be picked. Name it with `aria-label` or a `Field`. */
export function RadioGroup({
  className,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  disabled: disabledProp = false,
  'aria-label': ariaLabel,
  accessibilityLabel,
  ...props
}: RadioGroupProps) {
  const [value, setValue] = useControllableState<string | null>(
    valueProp,
    defaultValue,
    onValueChange as (next: string | null) => void,
  );
  const control = useFieldControl({
    name: ariaLabel ?? accessibilityLabel,
    disabled: disabledProp,
  });

  return (
    <RadioGroupContext
      value={{
        value,
        onValueChange: setValue,
        disabled: control.disabled,
        invalid: control.invalid,
      }}
    >
      <View
        accessibilityRole="radiogroup"
        aria-label={control.label}
        {...props}
        className={cn('items-start gap-4', className)}
      />
    </RadioGroupContext>
  );
}
