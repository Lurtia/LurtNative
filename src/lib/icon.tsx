import { cloneElement, isValidElement, type ReactNode } from 'react';

/**
 * An icon in the size and colour of its place, as `currentColor` does on the web.
 * A `size` or `color` of the icon's own wins.
 */
export function renderIcon(icon: ReactNode, { size, color }: { size: number; color: string }) {
  if (!isValidElement<{ size?: number; color?: string }>(icon)) return icon;
  return cloneElement(icon, {
    size: icon.props.size ?? size,
    color: icon.props.color ?? color,
  });
}
