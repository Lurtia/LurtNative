import { cva } from 'class-variance-authority';

/**
 * The classes of a `Heading`, for an element that has to look like one without
 * being rendered by it.
 */
export const headingVariants = cva('text-text', {
  variants: {
    // The Figma "Level" property.
    level: {
      'display-2xl': 'text-display-2xl',
      'display-xl': 'text-display-xl',
      'display-lg': 'text-display-lg',
      'display-md': 'text-display-md',
      'display-sm': 'text-display-sm',
      'display-xs': 'text-display-xs',
      h1: 'text-heading-h1',
      h2: 'text-heading-h2',
      h3: 'text-heading-h3',
      h4: 'text-heading-h4',
      h5: 'text-heading-h5',
      h6: 'text-heading-h6',
    },
  },
  defaultVariants: { level: 'display-2xl' },
});

/**
 * The classes of a `Text`, for an element that has to look like one without
 * being rendered by it.
 */
export const textVariants = cva('', {
  variants: {
    // The Figma "Size" and "Weight" properties; each pair is one text style.
    size: { xl: '', lg: '', md: '', sm: '', xs: '', '2xs': '' },
    weight: { regular: '', medium: '', semibold: '' },
    // The Figma "Tone" property.
    tone: {
      default: 'text-text',
      muted: 'text-text-muted',
      subtle: 'text-text-subtle',
      accent: 'text-accent',
      success: 'text-success',
      warning: 'text-warning',
      danger: 'text-danger',
      disabled: 'text-disabled-text',
    },
  },
  compoundVariants: [
    { size: 'xl', weight: 'regular', className: 'text-body-xl' },
    { size: 'xl', weight: 'medium', className: 'text-body-xl-medium' },
    { size: 'xl', weight: 'semibold', className: 'text-body-xl-semibold' },
    { size: 'lg', weight: 'regular', className: 'text-body-lg' },
    { size: 'lg', weight: 'medium', className: 'text-body-lg-medium' },
    { size: 'lg', weight: 'semibold', className: 'text-body-lg-semibold' },
    { size: 'md', weight: 'regular', className: 'text-body-md' },
    { size: 'md', weight: 'medium', className: 'text-body-md-medium' },
    { size: 'md', weight: 'semibold', className: 'text-body-md-semibold' },
    { size: 'sm', weight: 'regular', className: 'text-body-sm' },
    { size: 'sm', weight: 'medium', className: 'text-body-sm-medium' },
    { size: 'sm', weight: 'semibold', className: 'text-body-sm-semibold' },
    { size: 'xs', weight: 'regular', className: 'text-body-xs' },
    { size: 'xs', weight: 'medium', className: 'text-body-xs-medium' },
    { size: 'xs', weight: 'semibold', className: 'text-body-xs-semibold' },
    { size: '2xs', weight: 'regular', className: 'text-body-2xs' },
    { size: '2xs', weight: 'medium', className: 'text-body-2xs-medium' },
    { size: '2xs', weight: 'semibold', className: 'text-body-2xs-semibold' },
  ],
  defaultVariants: { size: 'xl', weight: 'regular', tone: 'default' },
});
