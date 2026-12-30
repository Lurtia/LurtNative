import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import {
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type ComponentRef,
} from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { FieldBox } from '../field/field-box';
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

/** A single line of text with a label, helper text and an error message. */
export function TextField({
  className,
  size = 'sm',
  label,
  helper,
  error,
  loading = false,
  loadingLabel = 'Loading',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onChangeText,
  onFocus,
  onBlur,
  leadingIcon,
  trailingIcon,
  disabled = false,
  multiline,
  style,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: TextFieldProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const inSheet = useBottomSheetInternal(true) !== null;
  const placeholder = useColor(disabled ? 'disabled-text' : 'text-muted');
  const accent = useColor('accent');
  const sizing = fieldSizes[size];
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const name = ariaLabel ?? accessibilityLabel ?? (typeof label === 'string' ? label : undefined);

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
        invalid={present(error)}
        disabled={disabled}
        // A tap anywhere in the pill types into it; the input is what is focused.
        accessible={false}
        onPress={() => input.current?.focus()}
      >
        <Adornment icon={leadingIcon} size={sizing.icon} disabled={disabled} />
        <View className="min-w-0 flex-1 self-stretch">
          <Input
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
            aria-label={name}
            aria-disabled={disabled}
            aria-busy={loading}
            accessibilityHint={accessibilityHint ?? fieldHint({ helper, error })}
            placeholderTextColor={placeholder}
            selectionColor={accent}
            cursorColor={accent}
            className={cn(
              'flex-1 p-0 font-sans web:outline-none',
              disabled ? 'text-disabled-text' : 'text-text',
            )}
            // No line height: it puts the text of an input off centre on iOS.
            style={[
              { fontSize: textStyles[sizing.text].fontSize, includeFontPadding: false },
              style,
            ]}
          />
        </View>
        <Adornment icon={trailingIcon} size={sizing.icon} disabled={disabled} />
        <LoadingLine loading={loading} label={loadingLabel} />
      </FieldBox>
    </FieldFrame>
  );
}
