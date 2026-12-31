import { cloneElement, isValidElement, type ReactNode } from 'react';

const ownLook = new WeakSet<object>();

/**
 * Marks a component that sits where an icon may, but keeps its own size and
 * colour, such as one that draws a `ColorDot` from its own `color`. Without it,
 * a row or a button gives it the muted colour of its icons.
 */
export function keepsOwnLook(component: object) {
  ownLook.add(component);
}

/**
 * An icon in the size and colour of its place, as `currentColor` does on the web.
 * A `size` or `color` of the icon's own wins.
 */
export function renderIcon(icon: ReactNode, { size, color }: { size: number; color: string }) {
  if (!isValidElement<{ size?: number; color?: string }>(icon)) return icon;
  if (typeof icon.type !== 'string' && ownLook.has(icon.type)) return icon;
  return cloneElement(icon, {
    size: icon.props.size ?? size,
    color: icon.props.color ?? color,
  });
}
