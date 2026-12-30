import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Platform, TextInput, View, type TextInputProps } from 'react-native';
import {
  interpolate,
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, moveTransition, stateTransition, usePresenceMotion } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { unseen } from '../../../lib/unseen';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useCycle } from '../../../lib/use-cycle';
import { Text } from '../../typography/text';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

export type OtpValidationType = 'numeric' | 'alpha' | 'alphanumeric';

export interface OtpInputProps
  extends
    Omit<TextInputProps, 'children' | 'editable' | 'value' | 'defaultValue' | 'multiline'>,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** How many characters the code has. @default 6 */
  length?: number;
  /** 44 or 52px circles. @default 'md' */
  size?: 'md' | 'lg';
  /**
   * A dash after every so many circles; `0` draws none.
   * @default half of an even `length` of 6 or more
   */
  groupSize?: number;
  /** What may be typed. @default 'numeric' */
  validationType?: OtpValidationType;
  /** Shows dots instead of the characters. @default false */
  mask?: boolean;
  value?: string;
  /** @default '' */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Runs once all circles are filled. */
  onValueComplete?: (value: string) => void;
  /** @default false */
  disabled?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const sizes = {
  md: { cell: 44, caret: 20, text: 'text-heading-h4' },
  lg: { cell: 52, caret: 24, text: 'text-[22px] leading-[27px] font-sans-semibold' },
};

const refused: Record<OtpValidationType, RegExp> = {
  numeric: /\D/g,
  alpha: /[^A-Za-z]/g,
  alphanumeric: /[^A-Za-z0-9]/g,
};

const cross = fade('quick', 'fast');

/** A ring that runs along the circles while the code is checked. */
function Wave({
  progress,
  index,
  length,
}: {
  progress: SharedValue<number>;
  index: number;
  length: number;
}) {
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => {
    // Each circle runs a little behind the one before it.
    const at = (progress.value - (reduced ? 0 : index / (length * 2)) + 1) % 1;
    return { opacity: interpolate(at, [0, 0.2, 0.4, 1], [0, 1, 0, 0]) };
  });
  return (
    <AnimatedView
      testID="otp-wave"
      className="absolute -inset-px rounded-full border-2 border-accent"
      style={style}
    />
  );
}

function Caret({ x, height, shown }: { x: number; height: number; shown: boolean }) {
  const reduced = useReducedMotion();
  const blink = useCycle(1000);
  const style = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : interpolate(blink.value, [0, 0.4, 0.5, 0.9, 1], [1, 1, 0, 0, 1]),
  }));
  return (
    <AnimatedView
      pointerEvents="none"
      testID="otp-caret"
      className="absolute start-0 top-0 bottom-0 justify-center"
      style={[
        { width: 2, opacity: shown ? 1 : 0, transform: [{ translateX: x - 1 }] },
        moveTransition(['transform', 'opacity'], 'quick', reduced),
      ]}
    >
      <AnimatedView className="w-0.5 rounded-full bg-accent" style={[{ height }, style]} />
    </AnimatedView>
  );
}

/**
 * A one-time code, a character to a circle. It is one input underneath, so the
 * code from a message can be pasted or filled in by the system.
 */
export function OtpInput({
  className,
  length = 6,
  size = 'md',
  groupSize = length >= 6 && length % 2 === 0 ? length / 2 : 0,
  validationType = 'numeric',
  mask = false,
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onValueComplete,
  onChangeText,
  onFocus,
  onBlur,
  disabled: disabledProp = false,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  style,
  ...props
}: OtpInputProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  const [centers, setCenters] = useState<number[]>([]);
  const inSheet = useBottomSheetInternal(true) !== null;
  const motion = usePresenceMotion({ scale: 0.6 });
  // One clock for the whole row.
  const wave = useCycle(1400);
  const control = useFieldControl({
    name: ariaLabel ?? accessibilityLabel ?? readText(label),
    hint: accessibilityHint ?? fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading, invalid } = control;
  useAnnouncement(loading, loadingLabel);
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const sizing = sizes[size];
  const chars = value.slice(0, length).split('');
  const at = Math.min(chars.length, length - 1);
  const what = validationType === 'numeric' ? 'digits' : 'characters';
  const entered = mask ? `${chars.length} ${what} entered` : chars.join(' ');

  return (
    <FieldFrame
      className={cn('items-start', className)}
      style={style}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      {/* A code is a number: left to right in every language. */}
      <View className="max-w-full flex-row items-center gap-2" style={{ direction: 'ltr' }}>
        {Array.from({ length }, (_, index) => {
          const char = chars[index];
          const active = focused && index === at;
          const dash = groupSize > 0 && index > 0 && index % groupSize === 0;
          return [
            dash ? (
              <View key={`dash-${index}`} aria-hidden className="h-0.5 w-2.5 bg-line-input" />
            ) : null,
            <View
              key={index}
              testID="otp-cell"
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              className="shrink"
              style={{ width: sizing.cell, aspectRatio: 1 }}
              onLayout={(event) => {
                const { x, width } = event.nativeEvent.layout;
                setCenters((before) => {
                  if (before[index] === x + width / 2) return before;
                  const next = [...before];
                  next[index] = x + width / 2;
                  return next;
                });
              }}
            >
              <AnimatedView
                className={cn(
                  'flex-1 items-center justify-center rounded-full border',
                  disabled
                    ? 'border-line bg-disabled-bg'
                    : invalid
                      ? 'border-danger bg-danger-field'
                      : 'border-line-input bg-surface',
                )}
                style={stateTransition(['backgroundColor', 'borderColor'])}
              >
                <AnimatedView
                  className={cn(
                    'absolute -inset-px rounded-full border-2',
                    active ? 'border-accent' : 'border-danger',
                  )}
                  style={[
                    { opacity: !disabled && (active || invalid) ? 1 : 0 },
                    stateTransition(['opacity', 'borderColor']),
                  ]}
                />
                <LayoutAnimationConfig skipEntering>
                  {char === undefined ? null : (
                    <AnimatedView
                      key={mask ? 'dot' : char}
                      entering={motion.entering}
                      exiting={motion.exiting}
                      className="absolute inset-0 items-center justify-center"
                    >
                      <Text
                        tone={disabled ? 'disabled' : 'default'}
                        className={sizing.text}
                        // The line height of the style is for running text.
                        maxFontSizeMultiplier={1.2}
                      >
                        {mask ? '•' : char}
                      </Text>
                    </AnimatedView>
                  )}
                </LayoutAnimationConfig>
                {loading ? (
                  <AnimatedView
                    entering={cross.entering}
                    exiting={cross.exiting}
                    className="absolute inset-0"
                  >
                    <Wave progress={wave} index={index} length={length} />
                  </AnimatedView>
                ) : null}
              </AnimatedView>
            </View>,
          ];
        })}
        {centers[at] === undefined ? null : (
          <Caret
            x={centers[at]}
            height={sizing.caret}
            shown={focused && !disabled && chars.length < length}
          />
        )}
        <Input
          disableFullscreenUI
          ref={input}
          keyboardType={validationType === 'numeric' ? 'number-pad' : 'default'}
          autoCapitalize={validationType === 'numeric' ? 'none' : 'characters'}
          textContentType="oneTimeCode"
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
          autoCorrect={false}
          spellCheck={false}
          {...props}
          value={value}
          editable={!disabled}
          caretHidden
          contextMenuHidden={false}
          onChangeText={(typed) => {
            const next = typed.replace(refused[validationType], '').slice(0, length);
            onChangeText?.(typed);
            if (next === value) return;
            setValue(next);
            if (next.length === length) onValueComplete?.(next);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          aria-label={control.label}
          aria-disabled={disabled}
          aria-busy={loading}
          accessibilityHint={control.hint ?? `${length} ${what}`}
          accessibilityValue={{ text: entered }}
          selectionColor="transparent"
          underlineColorAndroid="transparent"
          className="absolute inset-0 p-0 web:outline-none"
          // The text itself is not seen. It is tiny, so that a press anywhere
          // puts the insertion point after it.
          style={{ color: unseen, fontSize: 1 }}
        />
      </View>
    </FieldFrame>
  );
}
