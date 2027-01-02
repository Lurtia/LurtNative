import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';
import TriangleAlert from 'lucide-react-native/icons/triangle-exclamation-point';
import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { fade, layout as layoutMotion } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { useLiveRegion } from '../../../lib/use-announcement';
import { Text } from '../../typography/text';
import { FieldContext } from './field-context';

/** What the message under the control says about its value. */
export type FieldStatus = 'default' | 'invalid' | 'valid' | 'warning' | 'validating';

/** The label above the control, or beside it. */
export type FieldOrientation = 'vertical' | 'horizontal';

export interface FieldWrapperProps extends Omit<ViewProps, 'children'> {
  /** The name of the control. */
  label?: ReactNode;
  /** A line under the label that says what to put in. */
  description?: ReactNode;
  /** A line under the control. `status` gives it its colour and icon. */
  message?: ReactNode;
  /**
   * `invalid` also marks the control. `validating` shows the loading line in a
   * Lurt text field, select or input group, and the loading wave of an OTP
   * input, and marks it busy, unless its own `loading` says otherwise. A
   * disabled field is `disabled`, not a status.
   * @default 'default'
   */
  status?: FieldStatus;
  /** Marks the label with an asterisk, and tells a screen reader. @default false */
  required?: boolean;
  /** Says beside the label that the field may stay empty. @default false */
  optional?: boolean;
  /** The text of `optional`. @default 'Optional' */
  optionalLabel?: string;
  /**
   * `horizontal` puts the label and description in a column of their own. It
   * turns vertical where there is no room for both.
   * @default 'vertical'
   */
  orientation?: FieldOrientation;
  /** @default false */
  disabled?: boolean;
  /** Marks the control without a message of its own. */
  invalid?: boolean;
  /** Goes on the outermost element, as the other props do. */
  className?: string;
  /**
   * The control. A `TextField`, `PasswordInput`, `InputGroup`, `TagsInput`,
   * `Textarea` or `Select` here takes no `label`, `helper` or `error` of its
   * own. A `CheckboxGroup` has its own label and message: leave it out of a
   * `Field`.
   */
  children: ReactNode;
}

const icons: Partial<Record<FieldStatus, LucideIcon>> = {
  invalid: CircleX,
  valid: CircleCheck,
  warning: TriangleAlert,
};

const tones = {
  default: ['muted', 'text-muted'],
  invalid: ['danger', 'danger'],
  valid: ['success', 'success'],
  warning: ['warning', 'warning'],
  validating: ['muted', 'text-muted'],
} as const;

const motion = fade('quick', 'fast');

/** A count that changes is the same message; other words cross-fade. */
const withoutCounts = (text: string) => text.replace(/\d+/g, '#');

function Message({
  state,
  disabled,
  children,
}: {
  state: FieldStatus;
  disabled: boolean;
  children: ReactNode;
}) {
  const [tone, token] = tones[state];
  const color = useColor(disabled ? 'disabled-text' : token);
  const Icon = icons[state];
  const text = typeof children === 'string' ? children : undefined;
  // A count that moves as one types is not news each time.
  useLiveRegion(state === 'default' || text === undefined ? undefined : text);

  return (
    <AnimatedView
      key={`${state}:${text === undefined ? 'node' : withoutCounts(text)}`}
      entering={motion.entering}
      exiting={motion.exiting}
      className="flex-row items-start gap-1.5 pt-1.5"
    >
      {Icon ? (
        <View aria-hidden importantForAccessibility="no-hide-descendants" className="pt-px">
          <Icon size={14} color={color} />
        </View>
      ) : null}
      <Text
        size="xs"
        tone={disabled ? 'disabled' : tone}
        accessibilityRole={state === 'invalid' ? 'alert' : undefined}
        accessibilityLiveRegion={state === 'default' ? 'none' : 'polite'}
        className="min-w-0 shrink"
      >
        {children}
      </Text>
    </AnimatedView>
  );
}

/**
 * A label, a description, a message and a validation state around any control:
 * it names and describes the Lurt form control inside it.
 */
export function Field({
  label,
  description,
  message,
  status = 'default',
  required = false,
  optional = false,
  optionalLabel = 'Optional',
  orientation = 'vertical',
  disabled = false,
  invalid = false,
  className,
  children,
  ...props
}: FieldWrapperProps) {
  const horizontal = orientation === 'horizontal';
  const danger = useColor(disabled ? 'disabled-text' : 'danger');
  const marked = status === 'invalid' || invalid;
  const said = [
    description,
    message,
    required ? 'Required' : undefined,
    optional ? optionalLabel : undefined,
  ]
    .filter((part) => typeof part === 'string' && part !== '')
    .join('. ');

  return (
    <View
      {...props}
      className={cn(
        'w-full',
        horizontal ? 'flex-row flex-wrap items-start gap-x-6 gap-y-1.5' : 'flex-col',
        className,
      )}
    >
      <View className={cn('min-w-0', horizontal && 'w-50 max-w-full pt-0.5')}>
        {present(label) ? (
          // The control carries the name, so that it is read once.
          <AnimatedView
            layout={layoutMotion('quick')}
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className={cn(
              'flex-row flex-wrap items-center gap-x-1 self-start',
              horizontal ? 'mb-0.5' : 'mb-1.5',
            )}
          >
            <Text size="sm" tone={disabled ? 'disabled' : 'default'} className="text-label-sm">
              {label}
            </Text>
            {required ? (
              <AnimatedView entering={motion.entering} exiting={motion.exiting}>
                <Text size="sm" className="text-label-sm" style={{ color: danger }}>
                  *
                </Text>
              </AnimatedView>
            ) : null}
            {optional ? (
              <AnimatedView entering={motion.entering} exiting={motion.exiting}>
                <Text size="xs" tone={disabled ? 'disabled' : 'muted'}>
                  {optionalLabel}
                </Text>
              </AnimatedView>
            ) : null}
          </AnimatedView>
        ) : null}
        <AutoHeight>
          {present(description) ? (
            <AnimatedView
              key={typeof description === 'string' ? withoutCounts(description) : 'node'}
              entering={motion.entering}
              exiting={motion.exiting}
              className={horizontal ? undefined : 'pb-1.5'}
            >
              <Text size="xs" tone={disabled ? 'disabled' : 'muted'}>
                {description}
              </Text>
            </AnimatedView>
          ) : null}
        </AutoHeight>
      </View>
      {/* Beside the label while there is room for 224px of control, or under it. */}
      <View className={cn('min-w-0', horizontal && 'shrink grow basis-56')}>
        <FieldContext
          value={{
            label: readText(label),
            hint: said === '' ? undefined : said,
            invalid: marked,
            disabled,
            loading: status === 'validating',
          }}
        >
          {children}
        </FieldContext>
        <AutoHeight>
          {present(message) ? (
            <Message state={status} disabled={disabled}>
              {message}
            </Message>
          ) : null}
        </AutoHeight>
      </View>
    </View>
  );
}
