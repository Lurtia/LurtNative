import Plus from 'lucide-react-native/icons/plus';
import X from 'lucide-react-native/icons/x';
import { type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, type PressableProps, type View, type ViewProps } from 'react-native';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Text } from '../../typography/text';

export interface FilterChipProps extends Omit<PressableProps, 'children' | 'disabled' | 'style'> {
  /** What is filtered by, such as "Status". */
  label: string;
  /** What is set, such as "Done". With it the chip is active. */
  value?: string;
  /** Adds the X to an active chip. */
  onRemove?: () => void;
  /**
   * The name of the X, for translation.
   * @default `Remove ${label} filter`
   */
  removeLabel?: string;
  /** Before the label of a chip that is not active. @default a plus */
  icon?: ReactNode;
  /** @default false */
  disabled?: boolean;
  /** Added to the chip, which is around both of its buttons. */
  className?: string;
  /** The button of the chip. */
  ref?: Ref<ComponentRef<typeof View>>;
  style?: ViewProps['style'];
}

const swap = fade('quick', 'fast');
// A new value waits for the old one to be gone: two texts in one place cannot be read.
const next = fade('quick', 'fast').entering.delay(durations.fast);

/**
 * One filter: a button that adds or edits it, and once it has a `value`, an X
 * that removes it. `className` and `style` go to the chip, the other props and
 * `ref` to the button.
 */
export function FilterChip({
  label,
  value,
  onRemove,
  removeLabel = `Remove ${label} filter`,
  icon,
  disabled = false,
  className,
  style,
  onPressIn,
  onPressOut,
  ...props
}: FilterChipProps) {
  const active = value !== undefined && value !== '';
  const removable = active && onRemove !== undefined;
  const { pressed, handlers } = usePressState({ onPressIn, onPressOut });
  const ink = useColor(disabled ? 'disabled-text' : active ? 'accent-text' : 'text');
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');
  const tone = disabled ? 'text-disabled-text' : active ? 'text-accent' : 'text-text';

  return (
    <AnimatedView
      layout={layout('base')}
      className={cn(
        'min-h-9 max-w-full flex-row items-center rounded-control',
        active ? 'bg-accent-soft' : 'bg-surface-raised shadow-soft-2',
        pressed && (active ? 'bg-accent-soft-hover' : 'bg-surface-hover'),
        disabled && 'bg-disabled-bg shadow-none',
        className,
      )}
      style={[stateTransition(['backgroundColor'], pressed), style]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={active ? `${label} ${value}` : label}
        accessibilityState={{ disabled }}
        hitSlop={{ top: 4, bottom: 4 }}
        {...props}
        {...handlers}
        disabled={disabled}
        className={cn(
          'shrink flex-row items-center gap-1.5 self-stretch py-1 ps-3',
          removable ? 'pe-0' : 'pe-3',
        )}
      >
        {active ? null : (
          <AnimatedView aria-hidden entering={swap.entering} exiting={swap.exiting}>
            {renderIcon(icon ?? <Plus />, { size: 14, color: muted })}
          </AnimatedView>
        )}
        <Text size="sm" weight="medium" className={tone}>
          {label}
        </Text>
        {active ? (
          <AnimatedText
            key={value}
            entering={next}
            exiting={swap.exiting}
            numberOfLines={1}
            className={cn('max-w-56 shrink text-label-sm font-semibold', tone)}
          >
            {value}
          </AnimatedText>
        ) : null}
      </Pressable>
      {removable ? (
        <AnimatedView entering={swap.entering} exiting={swap.exiting}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={removeLabel}
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={onRemove}
            hitSlop={{ top: 6, bottom: 6, right: 6 }}
            className="me-0.5 size-8 items-center justify-center rounded-control active:bg-accent-soft-pressed"
          >
            <X size={14} color={ink} />
          </Pressable>
        </AnimatedView>
      ) : null}
    </AnimatedView>
  );
}
