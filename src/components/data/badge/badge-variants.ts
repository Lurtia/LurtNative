import { cva } from 'class-variance-authority';

export type BadgeVariant = 'soft' | 'solid' | 'outline';
export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

// As wide as its label, but never wider than its container. Every variant has a
// border, transparent unless outlined, so that all are one size.
export const badgeVariants = cva(
  'min-h-6 max-w-full shrink-0 flex-row items-center gap-1.5 self-start overflow-hidden rounded-control border py-px',
  {
    variants: {
      // The Figma "Style" property; `style` is taken in React.
      // 10px from the edge to the label as in Figma, the border counted in.
      variant: {
        soft: 'border-transparent px-[9px]',
        solid: 'border-transparent px-[9px]',
        outline: 'px-2.5',
      },
      tone: { neutral: '', accent: '', success: '', warning: '', danger: '', info: '' },
    },
    compoundVariants: [
      { variant: 'soft', tone: 'neutral', className: 'bg-neutral-soft' },
      { variant: 'soft', tone: 'accent', className: 'bg-accent-soft' },
      { variant: 'soft', tone: 'success', className: 'bg-success-soft' },
      { variant: 'soft', tone: 'warning', className: 'bg-warning-soft' },
      { variant: 'soft', tone: 'danger', className: 'bg-danger-soft' },
      { variant: 'soft', tone: 'info', className: 'bg-info-soft' },
      { variant: 'solid', tone: 'neutral', className: 'bg-text' },
      { variant: 'solid', tone: 'accent', className: 'bg-accent' },
      { variant: 'solid', tone: 'success', className: 'bg-success' },
      { variant: 'solid', tone: 'warning', className: 'bg-warning' },
      { variant: 'solid', tone: 'danger', className: 'bg-danger' },
      { variant: 'solid', tone: 'info', className: 'bg-info' },
      { variant: 'outline', tone: 'neutral', className: 'border-line-input' },
      { variant: 'outline', tone: 'accent', className: 'border-accent' },
      { variant: 'outline', tone: 'success', className: 'border-success' },
      { variant: 'outline', tone: 'warning', className: 'border-warning' },
      { variant: 'outline', tone: 'danger', className: 'border-danger' },
      { variant: 'outline', tone: 'info', className: 'border-info' },
    ],
    defaultVariants: { variant: 'soft', tone: 'neutral' },
  },
);

/** The colour of the label and the dot: a class and the token it paints. */
export const badgeInks = {
  soft: {
    neutral: ['text-text', 'text'],
    accent: ['text-accent', 'accent-text'],
    success: ['text-success', 'success'],
    warning: ['text-warning', 'warning'],
    danger: ['text-danger', 'danger'],
    info: ['text-info', 'info'],
  },
  solid: {
    neutral: ['text-surface', 'surface'],
    accent: ['text-on-accent', 'on-accent'],
    success: ['text-on-success', 'on-success'],
    warning: ['text-surface', 'surface'],
    danger: ['text-on-danger', 'on-danger'],
    info: ['text-surface', 'surface'],
  },
  outline: {
    neutral: ['text-text', 'text'],
    accent: ['text-accent', 'accent-text'],
    success: ['text-success', 'success'],
    warning: ['text-warning', 'warning'],
    danger: ['text-danger', 'danger'],
    info: ['text-info', 'info'],
  },
} as const;
