// The colours of the states of Button and IconButton (08-buttons).

/** The colour and emphasis of a button. */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'ghost-neutral'
  | 'ghost-danger'
  | 'soft'
  | 'danger';

/** 24, 28, 32, 40 or 48px high. */
export type ButtonSize = '2xs' | 'xs' | 'sm' | 'md' | 'lg';

/** A theme colour, for the label and the icons. */
export type ButtonInk =
  | 'on-accent'
  | 'text'
  | 'text-muted'
  | 'accent-text'
  | 'accent-text-hover'
  | 'accent-text-pressed'
  | 'danger'
  | 'danger-hover'
  | 'danger-pressed'
  | 'on-danger'
  | 'disabled-text';

interface Look {
  /** The fill and edge. */
  box: string;
  ink: ButtonInk;
}

interface VariantLooks {
  rest: Look;
  hover: Look;
  pressed: Look;
  disabled: Look;
  /** While loading, when it is not the look at rest. */
  loading?: Look;
  /** The ring of keyboard focus. */
  focus: string;
}

const accentFocus = 'web:focus-visible:shadow-focus-accent';
const dangerFocus = 'web:focus-visible:shadow-focus-danger';
// No fill, written as the fill to come at no opacity: `transparent` is a clear
// black, and a transition from it passes through grey.
const clearSurface = 'bg-surface-pressed/0';
const clearAccent = 'bg-accent-soft/0';
const clearDanger = 'bg-danger-soft/0';

export const buttonLooks: Record<ButtonVariant, VariantLooks> = {
  primary: {
    rest: { box: 'bg-accent', ink: 'on-accent' },
    hover: { box: 'bg-accent-hover', ink: 'on-accent' },
    pressed: { box: 'bg-accent-pressed', ink: 'on-accent' },
    disabled: { box: 'bg-disabled-bg', ink: 'disabled-text' },
    focus: accentFocus,
  },
  secondary: {
    rest: { box: 'bg-button-secondary shadow-elevation-1', ink: 'text' },
    hover: { box: 'bg-button-secondary-hover shadow-elevation-1', ink: 'text' },
    pressed: { box: 'bg-button-secondary-pressed', ink: 'text' },
    disabled: { box: 'bg-disabled-bg', ink: 'disabled-text' },
    loading: { box: 'bg-button-secondary shadow-elevation-1', ink: 'text-muted' },
    focus: accentFocus,
  },
  outline: {
    rest: { box: `border border-line-input ${clearSurface}`, ink: 'text' },
    hover: { box: 'border border-line-input bg-surface-hover', ink: 'text' },
    pressed: { box: 'border border-line-input bg-surface-pressed', ink: 'text' },
    disabled: { box: `border border-disabled-bg ${clearSurface}`, ink: 'disabled-text' },
    loading: { box: `border border-line-input ${clearSurface}`, ink: 'text-muted' },
    focus: accentFocus,
  },
  // Ghost and Soft stay blue under the finger: a stronger soft fill, and the text
  // steps up with it to keep its contrast.
  ghost: {
    rest: { box: clearAccent, ink: 'accent-text' },
    hover: { box: 'bg-accent-soft', ink: 'accent-text' },
    pressed: { box: 'bg-accent-soft-pressed', ink: 'accent-text-pressed' },
    disabled: { box: clearAccent, ink: 'disabled-text' },
    focus: accentFocus,
  },
  'ghost-neutral': {
    rest: { box: clearSurface, ink: 'text-muted' },
    hover: { box: 'bg-surface-hover', ink: 'text' },
    pressed: { box: 'bg-surface-pressed', ink: 'text' },
    disabled: { box: clearSurface, ink: 'disabled-text' },
    focus: accentFocus,
  },
  'ghost-danger': {
    rest: { box: clearDanger, ink: 'danger' },
    hover: { box: 'bg-danger-soft', ink: 'danger-hover' },
    pressed: { box: 'bg-danger-soft', ink: 'danger-pressed' },
    disabled: { box: clearDanger, ink: 'disabled-text' },
    focus: dangerFocus,
  },
  soft: {
    rest: { box: 'bg-accent-soft', ink: 'accent-text' },
    hover: { box: 'bg-accent-soft-hover', ink: 'accent-text-hover' },
    pressed: { box: 'bg-accent-soft-pressed', ink: 'accent-text-pressed' },
    disabled: { box: 'bg-disabled-bg', ink: 'disabled-text' },
    focus: accentFocus,
  },
  danger: {
    rest: { box: 'bg-danger', ink: 'on-danger' },
    hover: { box: 'bg-danger-hover', ink: 'on-danger' },
    pressed: { box: 'bg-danger-pressed', ink: 'on-danger' },
    disabled: { box: 'bg-disabled-bg', ink: 'disabled-text' },
    focus: dangerFocus,
  },
};

export const inkClass: Record<ButtonInk, string> = {
  'on-accent': 'text-on-accent',
  text: 'text-text',
  'text-muted': 'text-text-muted',
  'accent-text': 'text-accent',
  'accent-text-hover': 'text-accent-hover',
  'accent-text-pressed': 'text-accent-pressed',
  danger: 'text-danger',
  'danger-hover': 'text-danger-hover',
  'danger-pressed': 'text-danger-pressed',
  'on-danger': 'text-on-danger',
  'disabled-text': 'text-disabled-text',
};

export const buttonSizes: Record<
  ButtonSize,
  // `gap` is the one of `box`, in px, for an icon's place to close over.
  { box: string; text: string; height: number; icon: number; gap: number }
> = {
  '2xs': { box: 'min-h-6 gap-1 px-2 py-1', text: 'text-label-2xs', height: 24, icon: 12, gap: 4 },
  xs: { box: 'min-h-7 gap-1 px-2.5 py-1', text: 'text-label-xs', height: 28, icon: 14, gap: 4 },
  sm: { box: 'min-h-8 gap-1.5 px-3 py-1.5', text: 'text-label-sm', height: 32, icon: 16, gap: 6 },
  md: { box: 'min-h-10 gap-2 px-4 py-2', text: 'text-label-md', height: 40, icon: 16, gap: 8 },
  lg: { box: 'min-h-12 gap-2 px-5 py-2.5', text: 'text-label-xl', height: 48, icon: 20, gap: 8 },
};

/** Widens a control to the 44px a finger needs, however small it is drawn. */
export const touchSlop = (height: number) => Math.max(0, Math.ceil((44 - height) / 2));
