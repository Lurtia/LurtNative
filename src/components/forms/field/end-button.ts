import type { ButtonSize } from '../button/button-styles';
import type { FieldSize } from './field-styles';

/** The button at the end of a field, by the field's size. */
export const endButtons: Record<FieldSize, { size: ButtonSize; className?: string }> = {
  sm: { size: 'xs' },
  md: { size: 'sm' },
  lg: { size: 'md' },
};
