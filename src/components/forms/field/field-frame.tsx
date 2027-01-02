import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { fade } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useLiveRegion } from '../../../lib/use-announcement';
import { Text } from '../../typography/text';
import { fieldLabel } from './field-styles';

export interface FieldProps {
  /** Text above the control, and its accessible name. */
  label?: ReactNode;
  /** Text below the control. */
  helper?: ReactNode;
  /**
   * Marks the field invalid. A message replaces the helper text; `true` turns
   * the helper text red and keeps it.
   */
  error?: ReactNode;
  /**
   * Shows the loading line along the bottom of the field and marks the control
   * busy. Nothing else changes, and the field can still be used.
   * @default false
   */
  loading?: boolean;
  /**
   * What a screen reader announces when loading starts. An empty string says
   * nothing.
   * @default 'Loading'
   */
  loadingLabel?: string;
}

/** What a screen reader reads after the name of the control. */
export function fieldHint({ helper, error }: Pick<FieldProps, 'helper' | 'error'>) {
  const message = typeof error === 'string' ? error : helper;
  return typeof message === 'string' ? message : undefined;
}

const motion = fade('quick', 'fast');

/**
 * Label, control and message of a field. The helper text and the error message
 * cross-fade in one spot.
 */
export function FieldFrame({
  label,
  helper,
  error,
  disabled,
  className,
  style,
  children,
}: Pick<FieldProps, 'label' | 'helper' | 'error'> & {
  disabled?: boolean;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const invalid = present(error);
  const hasError = invalid && error !== true;
  const message = hasError ? error : helper;
  const tone = disabled ? 'disabled' : invalid ? 'danger' : 'muted';
  useLiveRegion(hasError && typeof error === 'string' ? error : undefined);

  return (
    <View className={cn('w-full', className)} style={style}>
      {present(label) ? (
        // The control carries the name, so that it is read once.
        <Text
          aria-hidden
          importantForAccessibility="no"
          accessibilityElementsHidden
          size="sm"
          className={cn(fieldLabel, disabled && 'text-disabled-text')}
        >
          {label}
        </Text>
      ) : null}
      {children}
      <AutoHeight>
        {present(message) ? (
          <AnimatedView
            key={`${hasError}:${typeof message === 'string' ? message : 'node'}`}
            entering={motion.entering}
            exiting={motion.exiting}
            className="pt-1.5"
          >
            <Text
              size="xs"
              tone={tone}
              accessibilityLiveRegion={hasError ? 'polite' : 'none'}
              accessibilityRole={hasError ? 'alert' : undefined}
            >
              {message}
            </Text>
          </AnimatedView>
        ) : null}
      </AutoHeight>
    </View>
  );
}
