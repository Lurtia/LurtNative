import { Children, Fragment, isValidElement, type ReactNode } from 'react';

/**
 * Children that are only text, such as `Save {count}`, as one string; otherwise
 * `undefined`. A string has to be inside a `Text`, so it decides how to draw.
 */
export function plainText(node: ReactNode) {
  const parts = Children.toArray(node);
  const text = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  return text && parts.length > 0 ? parts.join('') : undefined;
}

interface TextProps {
  children?: ReactNode;
  'aria-hidden'?: boolean;
}

const collect = (node: ReactNode): string =>
  Children.toArray(node)
    .map((part) => {
      if (typeof part === 'string' || typeof part === 'number') return String(part);
      if (!isValidElement<TextProps>(part) || part.props['aria-hidden']) return '';
      const text = collect(part.props.children);
      return part.type === Fragment ? text : ` ${text} `;
    })
    .join('');

/**
 * The text in a label, through the elements around it, to name something for a
 * screen reader. What a component of the caller's draws by itself is out of
 * reach: with nothing but that it is `undefined`.
 */
export function readText(node: ReactNode) {
  return collect(node).replace(/\s+/g, ' ').trim() || undefined;
}
