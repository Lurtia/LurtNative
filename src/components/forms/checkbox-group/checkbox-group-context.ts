import { createContext, useEffect } from 'react';

export type CheckboxGroupLayout = 'vertical' | 'horizontal' | 'tiles' | 'nested';

/** What a `CheckboxGroup` tells the checkboxes inside it. */
export interface CheckboxGroupContextValue {
  value: string[];
  onValueChange: (value: string[]) => void;
  allValues: string[];
  layout: CheckboxGroupLayout;
  disabled: boolean;
  invalid: boolean;
  /** The values of the boxes that are disabled on their own, which `parent` leaves alone. */
  locked: readonly string[];
  /** Adds one of those, and answers with what takes it away. */
  lock: (value: string) => () => void;
}

export const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

/** Tells the group of a box that its value is not to be changed. */
export function useLockedValue(
  group: CheckboxGroupContextValue | null,
  value: string | undefined,
  locked: boolean,
) {
  const lock = group?.lock;
  useEffect(() => {
    if (locked && value !== undefined) return lock?.(value);
  }, [lock, value, locked]);
}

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
        // What is disabled stays as it is.
        const open = group.allValues.filter((entry) => !group.locked.includes(entry));
        const full = open.every((entry) => group.value.includes(entry));
        const others = group.value.filter((entry) => !open.includes(entry));
        group.onValueChange(full ? others : [...others, ...open]);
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
