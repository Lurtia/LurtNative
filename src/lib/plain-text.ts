import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';

/**
 * Children that are only text, such as `Save {count}`, as one string; otherwise
 * `undefined`. A string has to be inside a `Text`, so it decides how to draw.
 */
export function plainText(node: ReactNode) {
  const parts = Children.toArray(node);
  const text = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  return text && parts.length > 0 ? parts.join('') : undefined;
}

/**
 * Children with each run of text joined into one string, such as `Order {id}`
 * beside an element, so that each string can be put in a `Text` of its own.
 */
export function textRuns(node: ReactNode) {
  const runs: (string | ReactElement)[] = [];
  for (const part of Children.toArray(node)) {
    if (typeof part === 'string' || typeof part === 'number') {
      const last = runs.at(-1);
      if (typeof last === 'string') runs[runs.length - 1] = last + part;
      else runs.push(String(part));
    } else if (isValidElement(part)) runs.push(part);
  }
  return runs;
}

/** Draws each run of text among the children with `draw`, and leaves the elements. */
export function drawRuns(node: ReactNode, draw: (text: string, key: string) => ReactElement) {
  return textRuns(node).map((run, index) =>
    typeof run === 'string' ? draw(run, `text-${index}`) : run,
  );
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
