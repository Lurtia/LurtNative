import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AutoHeight } from '../../../lib/auto-height';
import { AnimatedView } from '../../../lib/animated';
import { fade } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { Text } from '../../typography/text';

export interface ChoiceTextProps {
  /** Text beside the control, and its name. Without it, give it an `aria-label`. */
  label?: ReactNode;
  /** A second line under the label. */
  description?: ReactNode;
}

/** The name and description a screen reader reads for the control. */
export function choiceAria(
  { label, description }: ChoiceTextProps,
  own: { 'aria-label'?: string | undefined; accessibilityHint?: string | undefined },
) {
  return {
    'aria-label': own['aria-label'] ?? (typeof label === 'string' ? label : undefined),
    accessibilityHint:
      own.accessibilityHint ?? (typeof description === 'string' ? description : undefined),
  };
}

const motion = fade('quick', 'fast');

function Line({
  children,
  size,
  tone,
  className,
}: {
  children: ReactNode;
  size: 'label' | 'description';
  tone: 'default' | 'muted' | 'disabled';
  className?: string;
}) {
  return (
    <AnimatedView
      key={typeof children === 'string' ? children : 'node'}
      entering={motion.entering}
      exiting={motion.exiting}
      className={className}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text
          size={size === 'label' ? 'md' : 'xs'}
          tone={tone}
          className={size === 'label' ? 'text-label-md' : undefined}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </AnimatedView>
  );
}

/** The text beside a checkbox or switch. All of it toggles the control. */
export function ChoiceText({
  label,
  description,
  disabled,
}: ChoiceTextProps & { disabled: boolean }) {
  if (!present(label) && !present(description)) return null;
  return (
    <View className="min-w-0 shrink">
      <AutoHeight>
        {present(label) ? (
          <Line size="label" tone={disabled ? 'disabled' : 'default'}>
            {label}
          </Line>
        ) : null}
        {present(description) ? (
          <Line
            size="description"
            tone={disabled ? 'disabled' : 'muted'}
            className={present(label) ? 'pt-0.5' : undefined}
          >
            {description}
          </Line>
        ) : null}
      </AutoHeight>
    </View>
  );
}
