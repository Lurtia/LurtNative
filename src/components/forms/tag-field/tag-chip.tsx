import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import type { FieldSize } from '../field/field-styles';
import { Leading } from '../select/option-list';

/** 24, 28 or 32px high. */
export const chipHeights: Record<FieldSize, string> = { sm: 'h-6', md: 'h-7', lg: 'h-8' };

const motion = fade('quick', 'fast');

/**
 * A picked value inside a field, with a button that removes it. Not the `Tag`
 * of the data components, which it should be once there is one.
 */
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
  const ink = useColor(disabled ? 'disabled-text' : 'accent-text');

  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      layout={layout('quick')}
      className={cn(
        'max-w-full flex-row items-center gap-1 rounded-control ps-2.5',
        onRemove ? 'pe-1' : 'pe-2.5',
        chipHeights[size],
        disabled ? 'bg-disabled-bg' : 'bg-accent-soft',
      )}
    >
      {present(leading) ? <Leading disabled={disabled}>{leading}</Leading> : null}
      <Text
        size="sm"
        numberOfLines={1}
        className={cn('shrink text-label-sm', disabled ? 'text-disabled-text' : 'text-accent')}
      >
        {label}
      </Text>
      {onRemove ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${removeLabel} ${label}`}
          hitSlop={10}
          onPress={onRemove}
          className="size-5 items-center justify-center rounded-full web:outline-none"
        >
          <View aria-hidden>
            <X size={14} color={ink} />
          </View>
        </Pressable>
      ) : null}
    </AnimatedView>
  );
}
