import type { ReactNode } from 'react';

import { AnimatedView } from '../../../lib/animated';
import { fade, layout } from '../../../lib/motion';
import { Tag } from '../../data/tag';
import type { FieldSize } from '../field/field-styles';

/** 24, 28 or 32px high, as the tags are. */
export const chipHeights: Record<FieldSize, string> = { sm: 'h-6', md: 'h-7', lg: 'h-8' };

const motion = fade('quick', 'fast');

/** A picked value inside a field: a `Tag` that comes and goes with the value. */
export function TagChip({
  label,
  leading,
  size,
  disabled,
  removeLabel,
  onRemove,
}: {
  label: string;
  leading?: ReactNode;
  size: FieldSize;
  disabled: boolean;
  removeLabel: string;
  /** Without it the chip only shows. */
  onRemove?: (() => void) | undefined;
}) {
  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      layout={layout('quick')}
      className="max-w-full"
    >
      <Tag
        // The value says whether it is there, not the tag.
        open
        tone="accent"
        size={size}
        icon={leading}
        disabled={disabled}
        removable={onRemove !== undefined}
        removeLabel={removeLabel}
        onOpenChange={() => onRemove?.()}
      >
        {label}
      </Tag>
    </AnimatedView>
  );
}
