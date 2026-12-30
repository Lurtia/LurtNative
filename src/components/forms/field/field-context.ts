import { createContext, useContext } from 'react';

/** What a `Field` tells the control inside it. */
export interface FieldContextValue {
  /** The name of the control. */
  label: string | undefined;
  /** What a screen reader reads after the name. */
  hint: string | undefined;
  invalid: boolean;
  disabled: boolean;
  loading: boolean;
}

export const FieldContext = createContext<FieldContextValue | null>(null);

/**
 * The name, hint and states of a control: its own where it has them, or else
 * those of the `Field` around it.
 */
export function useFieldControl({
  name,
  hint,
  invalid = false,
  disabled = false,
  loading,
}: {
  name?: string | undefined;
  hint?: string | undefined;
  invalid?: boolean;
  disabled?: boolean;
  loading?: boolean | undefined;
}): FieldContextValue {
  const field = useContext(FieldContext);
  return {
    label: name ?? field?.label,
    hint: hint ?? field?.hint,
    invalid: invalid || (field?.invalid ?? false),
    disabled: disabled || (field?.disabled ?? false),
    loading: loading ?? field?.loading ?? false,
  };
}
