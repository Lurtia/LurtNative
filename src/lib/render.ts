import { cloneElement, type ReactElement } from 'react';

import { cn } from './cn';

type AnyProps = Record<string, unknown>;

/**
 * The props of a component and those of the element passed as `render`, together:
 * handlers both run, the element's first, classes merge, and its other props win.
 */
export function mergeProps(own: AnyProps, theirs: AnyProps): AnyProps {
  const merged: AnyProps = { ...own, ...theirs };
  for (const key of Object.keys(theirs)) {
    const ours = own[key];
    const its = theirs[key];
    if (/^on[A-Z]/.test(key) && typeof ours === 'function' && typeof its === 'function') {
      merged[key] = (...args: unknown[]) => {
        its(...args);
        ours(...args);
      };
    } else if (key === 'className') {
      merged[key] = cn(ours as string | undefined, its as string | undefined);
    } else if (key === 'style' && ours !== undefined) {
      merged[key] = [ours, its];
    }
  }
  return merged;
}

/** Renders `element` with `props` merged into its own: the `render` prop. */
export function renderWith(element: ReactElement, props: object): ReactElement {
  return cloneElement(element, mergeProps(props as AnyProps, element.props as AnyProps));
}
