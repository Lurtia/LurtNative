import { createContext } from 'react';

import type { FieldSize } from '../field/field-styles';

/** What an `InputGroup` tells its addons. */
export const InputGroupContext = createContext<{ size: FieldSize; disabled: boolean }>({
  size: 'sm',
  disabled: false,
});

/**
 * 24, 32 or 40px: an addon leaves 4px of the field around it. It grows with the
 * text where the reader has made that larger.
 */
export const addonHeights: Record<FieldSize, string> = {
  sm: 'min-h-6',
  md: 'min-h-8',
  lg: 'min-h-10',
};

/** The same, for a button that holds an icon alone. */
export const addonBoxes: Record<FieldSize, string> = { sm: 'h-6 w-6', md: 'h-8', lg: 'h-10' };

/** As wide as high at least, so that one character makes a circle. */
export const addonWidths: Record<FieldSize, string> = {
  sm: 'min-w-6',
  md: 'min-w-8',
  lg: 'min-w-10',
};

export const addonTextSizes = { sm: 'sm', md: 'md', lg: 'lg' } as const;
