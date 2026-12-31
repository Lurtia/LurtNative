import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { cn } from '../../../lib/cn';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { FieldBox } from '../field/field-box';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { LoadingLine } from '../field/loading-line';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

/**
 * Besides these, takes every prop of React Native's `TextInput`. Give it a
 * `label`, or an `aria-label` where there is no room for one.
 */
export interface TextareaProps
  extends
    Omit<TextInputProps, 'children' | 'editable' | 'value' | 'defaultValue' | 'multiline'>,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  value?: string;
  /** @default '' */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** How many lines of text show. It is never less than 96px high. @default 3 */
  rows?: number;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/**
 * A multi-line text field with a label and a helper or error message under it.
 * It does not grow as you type: `rows` sets its height.
 */
export function Textarea({
  className,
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
  rows = 3,
  disabled: disabledProp = false,
  style,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: TextareaProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const inSheet = useBottomSheetInternal(true) !== null;
  const control = useFieldControl({
    name: ariaLabel ?? accessibilityLabel ?? readText(label),
    hint: accessibilityHint ?? fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading } = control;
  const placeholder = useColor(disabled ? 'disabled-text' : 'text-muted');
  const accent = useColor('accent');
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const { fontSize, lineHeight } = textStyles['body-md'];
  // The text, with 11px above it, and 3px and a 1px edge around them.
  const height = Math.max(96, rows * lineHeight + 16);

  return (
    <FieldFrame
      className={className}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <FieldBox
        size="md"
        focused={focused}
        invalid={control.invalid}
        disabled={disabled}
        accessible={false}
        onPress={() => input.current?.focus()}
        // A strip under the text stays for the loading line.
        className="items-stretch rounded-control-lg px-0 pt-[11px] pb-[3px]"
        ringClassName="rounded-control-lg"
      >
        <View className="min-w-0 flex-1" style={{ height: height - 16 }}>
          <Input
            disableFullscreenUI
            ref={input}
            {...props}
            multiline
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
            aria-label={control.label}
            aria-disabled={disabled}
            aria-busy={loading}
            accessibilityHint={control.hint}
            placeholderTextColor={placeholder}
            selectionColor={accent}
            cursorColor={accent}
            textAlignVertical="top"
            className={cn(
              'flex-1 px-[15px] py-0 font-sans web:resize-none web:outline-none',
              disabled ? 'text-disabled-text' : 'text-text',
            )}
            style={[{ fontSize, lineHeight, includeFontPadding: false, paddingTop: 0 }, style]}
          />
        </View>
        <LoadingLine loading={loading} label={loadingLabel} />
      </FieldBox>
    </FieldFrame>
  );
}
