import { cva } from 'class-variance-authority';

import { buttonLooks, buttonSizes, type ButtonSize, type ButtonVariant } from './button-styles';

const variants = Object.fromEntries(
  Object.entries(buttonLooks).map(([variant, looks]) => [
    variant,
    `${looks.rest.box} ${looks.focus}`,
  ]),
) as Record<ButtonVariant, string>;
const sizes = Object.fromEntries(
  Object.entries(buttonSizes).map(([size, sizing]) => [size, sizing.box]),
) as Record<ButtonSize, string>;

/** The classes of the box of a `Button`, for another element that should look like one. */
export const buttonVariants = cva(
  'max-w-full flex-row items-center justify-center rounded-control-lg web:outline-none',
  {
    variants: { variant: variants, size: sizes },
    defaultVariants: { variant: 'primary', size: 'sm' },
  },
);

/** The classes of the box of an `IconButton`, for another element that should look like one. */
export const iconButtonVariants = cva(
  'items-center justify-center rounded-control web:outline-none',
  {
    variants: {
      variant: variants,
      size: { '2xs': 'size-6', xs: 'size-7', sm: 'size-8', md: 'size-10', lg: 'size-12' },
    },
    defaultVariants: { variant: 'primary', size: 'sm' },
  },
);
