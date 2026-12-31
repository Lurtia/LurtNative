import { cva } from 'class-variance-authority';

import type { ColorToken } from '../../../theme/tokens';

export type TagSize = 'sm' | 'md' | 'lg';
export type TagTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

/** The classes of a `Tag`, for another element that should look like one. */
export const tagVariants = cva(
  'max-w-full shrink-0 flex-row items-center gap-0.5 self-start overflow-hidden rounded-control',
  {
    variants: {
      tone: {
        neutral: 'bg-row',
        accent: 'bg-accent-soft',
        success: 'bg-success-soft',
        warning: 'bg-warning-soft',
        danger: 'bg-danger-soft',
        info: 'bg-info-soft',
      },
      size: { sm: 'min-h-6 px-1.5 py-px', md: 'min-h-7 px-2 py-px', lg: 'min-h-8 px-2.5 py-px' },
    },
    defaultVariants: { tone: 'neutral', size: 'sm' },
  },
);

/** The classes of a `ChoiceChip` that is off, for another element that should look like one. */
export const choiceChipVariants = cva(
  'max-w-full flex-row items-center justify-center self-start overflow-hidden rounded-control bg-row px-3.5 py-1',
  {
    variants: { size: { sm: 'min-h-7', md: 'min-h-8' } },
    defaultVariants: { size: 'sm' },
  },
);

interface Ink {
  text: string;
  token: ColorToken;
  /** The fill of the whole pill while its X is pressed. */
  pressed: string;
  pressedText: string;
  pressedToken: ColorToken;
}

export const tagInks: Record<TagTone, Ink> = {
  neutral: {
    text: 'text-text',
    token: 'text',
    pressed: 'bg-neutral-soft',
    pressedText: 'text-text',
    pressedToken: 'text',
  },
  accent: {
    text: 'text-accent',
    token: 'accent-text',
    pressed: 'bg-accent',
    pressedText: 'text-on-accent',
    pressedToken: 'on-accent',
  },
  success: {
    text: 'text-success',
    token: 'success',
    pressed: 'bg-success',
    pressedText: 'text-on-success',
    pressedToken: 'on-success',
  },
  warning: {
    text: 'text-warning',
    token: 'warning',
    pressed: 'bg-warning',
    pressedText: 'text-surface',
    pressedToken: 'surface',
  },
  danger: {
    text: 'text-danger',
    token: 'danger',
    pressed: 'bg-danger',
    pressedText: 'text-on-danger',
    pressedToken: 'on-danger',
  },
  info: {
    text: 'text-info',
    token: 'info',
    pressed: 'bg-info',
    pressedText: 'text-surface',
    pressedToken: 'surface',
  },
};

/**
 * The room around a removable tag that still counts as its X, which is 44pt with
 * it. The boxes that hold the tag need it too: a touch outside a box that cuts
 * its content never gets to what is within.
 */
export const tagReach = { top: 10, bottom: 10, right: 11 } as const;

export const tagSizes: Record<
  TagSize,
  { text: string; icon: number; slop: number; edge: string; reach: string }
> = {
  // `edge` takes the X over the end padding of the chip and `reach` gives the
  // room back inside it: a `hitSlop` does not reach past the box around a button.
  sm: { text: 'text-label-xs', icon: 12, slop: 16, edge: '-ms-1 -me-1.5', reach: 'ps-1 pe-1.5' },
  md: { text: 'text-label-sm', icon: 14, slop: 15, edge: '-ms-1 -me-2', reach: 'ps-1 pe-2' },
  lg: { text: 'text-label-md', icon: 16, slop: 14, edge: '-ms-1 -me-2.5', reach: 'ps-1 pe-2.5' },
};
