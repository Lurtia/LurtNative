import { cva } from 'class-variance-authority';

/** The classes of a `Card`, for a view that has to be styled like one. */
export const cardVariants = cva('gap-2 rounded-xl p-5', {
  variants: {
    // The Figma "Type" property.
    variant: {
      elevated: 'bg-surface-raised shadow-elevation-1',
      soft: 'bg-surface-raised shadow-soft-3',
      outlined: 'border border-line bg-surface-raised',
      flat: 'bg-surface-hover',
    },
  },
  defaultVariants: { variant: 'elevated' },
});
