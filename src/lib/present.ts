import type { ReactNode } from 'react';

/** Whether there is anything to draw: `0` is content, `''` and booleans are not. */
export const present = (node: ReactNode) =>
  node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';
