import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import { themeKeys } from '../theme/tokens';

// Without this, tailwind-merge reads `text-label-sm` as a text colour and drops
// it next to `text-on-accent`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [...themeKeys.text],
      container: [...themeKeys.container],
      shadow: [...themeKeys.shadow],
      ease: [...themeKeys.ease],
      radius: [...themeKeys.radius],
      spacing: [...themeKeys.spacing],
    },
    classGroups: {
      duration: [{ duration: [...themeKeys.duration] }],
    },
  },
});

/** Joins class names; a later Tailwind class wins over an earlier one it conflicts with. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
