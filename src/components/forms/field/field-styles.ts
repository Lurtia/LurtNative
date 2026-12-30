// What TextField and Select share (09-inputs, 10-select).

/** 32, 40 or 48px high; on a touch screen the first two are 44px. */
export type FieldSize = 'sm' | 'md' | 'lg';

export const fieldLabel = 'mb-1.5 self-start text-label-sm';

/** A pill control. The padding is one less than in Figma: the border takes that pixel. */
export const fieldSizes: Record<
  FieldSize,
  { box: string; text: 'body-sm' | 'body-md' | 'body-lg'; icon: number }
> = {
  sm: { box: 'min-h-11 gap-1.5 px-[11px] web:pointer-fine:min-h-8', text: 'body-sm', icon: 16 },
  md: { box: 'min-h-11 gap-2 px-[15px] web:pointer-fine:min-h-10', text: 'body-md', icon: 16 },
  lg: { box: 'min-h-12 gap-2 px-[19px]', text: 'body-lg', icon: 20 },
};

/** The same as sizes of `Text`. */
export const fieldTextSizes = { sm: 'sm', md: 'md', lg: 'lg' } as const;
