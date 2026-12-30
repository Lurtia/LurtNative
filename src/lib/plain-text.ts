import { Children, type ReactNode } from 'react';

/**
 * Children that are only text, such as `Save {count}`, as one string; otherwise
 * `undefined`. A string has to be inside a `Text`, so it decides how to draw.
 */
export function plainText(node: ReactNode) {
  const parts = Children.toArray(node);
  const text = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  return text && parts.length > 0 ? parts.join('') : undefined;
}
