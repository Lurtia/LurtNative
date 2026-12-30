import { useCallback, useState } from 'react';

/** A value held by the caller (`value`) or by the component (`defaultValue`). */
export function useControllableState<Value>(
  value: Value | undefined,
  defaultValue: Value,
  onChange?: (next: Value) => void,
) {
  const [own, setOwn] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : own;
  const set = useCallback(
    (next: Value) => {
      if (!controlled) setOwn(next);
      onChange?.(next);
    },
    [controlled, onChange],
  );
  return [current, set] as const;
}
