import { createContext } from 'react';

export type ToggleVariant = 'ghost' | 'outline';
/** 24, 32, 40 or 48px high. */
export type ToggleSize = 'xs' | 'sm' | 'md' | 'lg';

/** What a `ToggleGroup` tells its toggles. */
export const ToggleGroupContext = createContext<{
  variant: ToggleVariant;
  size: ToggleSize;
  joined: boolean;
  disabled: boolean;
  value: string[];
  toggle: (value: string) => void;
} | null>(null);
