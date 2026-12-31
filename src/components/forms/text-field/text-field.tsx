import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import {
  useImperativeHandle,
  type ComponentProps,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type ComponentRef,
} from 'react';
import { Platform, TextInput, type TextInputProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { FieldBox } from '../field/field-box';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine } from '../field/loading-line';

// The sheet's own input moves the sheet out of the keyboard's way.
const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

/**
 * Besides these, takes every prop of React Native's `TextInput`. Give it a
 * `label`, or an `aria-label` where there is no room for one.
 */
export interface TextFieldProps
  extends Omit<TextInputProps, 'children' | 'editable' | 'value' | 'defaultValue'>, FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /**
   * 32, 40 or 48px high; on a touch screen the first two are 44px.
   * @default 'sm'
   */
  size?: FieldSize;
  value?: string;
  /** @default '' */
  defaultValue?: string;
  /** Runs with the new text on every change. */
  onValueChange?: (value: string) => void;
  /** A decorative icon before the text. */
  leadingIcon?: ReactNode;
  /**
   * An icon after the text, or a small button such as "show password". Name the
   * button yourself.
   */
  trailingIcon?: ReactNode;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const iconMotion = fade('quick', 'fast');

function Adornment({ icon, size, disabled }: { icon: ReactNode; size: number; disabled: boolean }) {
  const color = useColor(disabled ? 'disabled-text' : 'text-muted');
  if (!present(icon)) return null;
  return (
    <AnimatedView
      entering={iconMotion.entering}
      exiting={iconMotion.exiting}
      layout={layout('quick')}
    >
      {renderIcon(icon, { size, color })}
    </AnimatedView>
  );
}

/** What the other fields of a single line build on. Not part of the public API. */
export interface TextFieldBaseProps extends TextFieldProps {
  /** Before the leading icon, as it is: an addon, or a button. */
  startSlot?: ReactNode;
  /** After the trailing icon, as it is. */
  endSlot?: ReactNode;
  /** Goes on the pill. */
  boxClassName?: string;
  /** Goes on the input, after its own classes. */
  inputClassName?: string;
  /** Goes around the input. */
  inputStyle?: ComponentProps<typeof AnimatedView>['style'];
}

/** A single line of text with a label, helper text and an error message. */
export function TextField(props: TextFieldProps) {
  return <TextFieldBase {...props} />;
}

export function TextFieldBase({
  className,
  size = 'sm',
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onChangeText,
  onFocus,
  onBlur,
  leadingIcon,
  trailingIcon,
  disabled: disabledProp = false,
  startSlot,
  endSlot,
  boxClassName,
  inputStyle,
  inputClassName,
  multiline,
  style,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: TextFieldBaseProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const inSheet = useBottomSheetInternal(true) !== null;
  const field = useFieldControl({
    name: ariaLabel ?? accessibilityLabel ?? readText(label),
    hint: accessibilityHint ?? fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading } = field;
  const placeholder = useColor(disabled ? 'disabled-text' : 'text-muted');
  const accent = useColor('accent');
  const sizing = fieldSizes[size];
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;

  return (
    <FieldFrame
      className={className}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <FieldBox
        size={size}
        focused={focused}
        invalid={field.invalid}
        disabled={disabled}
        // A tap anywhere in the pill types into it; the input is what is focused.
        accessible={false}
        className={boxClassName}
        onPress={() => input.current?.focus()}
      >
        {startSlot}
        <Adornment icon={leadingIcon} size={sizing.icon} disabled={disabled} />
        <AnimatedView className="min-w-0 flex-1 self-stretch" style={inputStyle}>
          <Input
            disableFullscreenUI
            ref={input}
            {...props}
            multiline={multiline}
            value={value}
            onChangeText={(text) => {
              setValue(text);
              onChangeText?.(text);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            editable={!disabled}
            aria-label={field.label}
            aria-disabled={disabled}
            aria-busy={loading}
            accessibilityHint={field.hint}
            placeholderTextColor={placeholder}
            selectionColor={accent}
            cursorColor={accent}
            className={cn(
              'flex-1 px-0 py-0 font-sans web:outline-none',
              disabled ? 'text-disabled-text' : 'text-text',
              inputClassName,
            )}
            // No line height: it puts the text of an input off centre on iOS.
            style={[
              { fontSize: textStyles[sizing.text].fontSize, includeFontPadding: false },
              style,
            ]}
          />
        </AnimatedView>
        <Adornment icon={trailingIcon} size={sizing.icon} disabled={disabled} />
        {endSlot}
        <LoadingLine loading={loading} label={loadingLabel} />
      </FieldBox>
    </FieldFrame>
  );
}
