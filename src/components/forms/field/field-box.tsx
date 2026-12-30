import { type ReactNode, type Ref, type ComponentRef } from 'react';
import { Platform, type PressableProps, type View } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';
import { fieldSizes, type FieldSize } from './field-styles';

/**
 * The role of a field that opens a list. iOS has no trait for a combobox, and
 * without one VoiceOver does not tell it apart from text.
 */
export const pickerRole = Platform.OS === 'ios' ? 'button' : 'combobox';

export interface FieldBoxProps extends Omit<PressableProps, 'children' | 'style'> {
  size: FieldSize;
  /** Where the keyboard is, or the list is open. */
  focused: boolean;
  invalid: boolean;
  disabled: boolean;
  className?: string;
  /** Goes on the 2px edge: the corners of a box that is not a pill. */
  ringClassName?: string;
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The pill of a text field and a select: a 1px edge, and a 2px one over it on
 * focus and error, so that only its colour changes and nothing shifts.
 */
export function FieldBox({
  size,
  focused,
  invalid,
  disabled,
  className,
  ringClassName,
  children,
  ...props
}: FieldBoxProps) {
  return (
    <AnimatedPressable
      disabled={disabled}
      {...props}
      className={cn(
        'w-full flex-row items-center rounded-control border web:outline-none',
        disabled
          ? 'border-line bg-disabled-bg'
          : invalid
            ? 'border-danger bg-danger-field'
            : 'border-line-input bg-surface',
        fieldSizes[size].box,
        className,
      )}
      style={stateTransition(['backgroundColor', 'borderColor'])}
    >
      {children}
      <AnimatedView
        pointerEvents="none"
        className={cn(
          'absolute -inset-px rounded-control border-2',
          // Focus wins over error: a select has no caret, so the edge is all
          // that shows where the keyboard is.
          focused ? 'border-accent' : 'border-danger',
          ringClassName,
        )}
        style={[
          { opacity: !disabled && (focused || invalid) ? 1 : 0 },
          stateTransition(['opacity', 'borderColor']),
        ]}
      />
    </AnimatedPressable>
  );
}
