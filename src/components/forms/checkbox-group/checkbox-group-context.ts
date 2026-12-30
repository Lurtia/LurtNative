import { createContext } from 'react';

export type CheckboxGroupLayout = 'vertical' | 'horizontal' | 'tiles' | 'nested';

/** What a `CheckboxGroup` tells the checkboxes inside it. */
export interface CheckboxGroupContextValue {
  value: string[];
  onValueChange: (value: string[]) => void;
  allValues: string[];
  layout: CheckboxGroupLayout;
  disabled: boolean;
  invalid: boolean;
}

export const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

/** What a checkbox of a group shows, and what a press on it does. */
export function groupChoice(
  group: CheckboxGroupContextValue,
  { value, parent }: { value: string | undefined; parent: boolean },
) {
  if (parent) {
    const picked = group.allValues.filter((entry) => group.value.includes(entry)).length;
    const all = group.allValues.length > 0 && picked === group.allValues.length;
    return {
      checked: all,
      indeterminate: !all && picked > 0,
      toggle: () => {
        const others = group.value.filter((entry) => !group.allValues.includes(entry));
        group.onValueChange(all ? others : [...others, ...group.allValues]);
      },
    };
  }
  if (value === undefined) return null;
  const checked = group.value.includes(value);
  return {
    checked,
    indeterminate: false,
    toggle: () =>
      group.onValueChange(
        checked ? group.value.filter((entry) => entry !== value) : [...group.value, value],
      ),
  };
}
