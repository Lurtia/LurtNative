import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import { AccessibilityInfo, Platform, TextInput, View, type TextInputProps } from 'react-native';
import { Keyframe, LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { bezier, fade, stateTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { unseen } from '../../../lib/unseen';
import { durations, textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { touchSlop } from '../button/button-styles';
import { usePressState } from '../button/use-press-state';
import { FieldBox } from '../field/field-box';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldSizes, type FieldSize } from '../field/field-styles';
import { LoadingLine } from '../field/loading-line';
import { clamp, formatNumber, parseNumber, stepped } from './number';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

export interface NumberInputProps
  extends
    Omit<TextInputProps, 'children' | 'editable' | 'value' | 'defaultValue' | 'multiline'>,
    FieldProps {
  /** Goes on the outermost element; other props go on the input. */
  className?: string;
  /** 112, 136 or 160px wide. @default 'sm' */
  size?: FieldSize;
  value?: number | null;
  /** @default null */
  defaultValue?: number | null;
  /** Runs on every change, typed or pressed. */
  onValueChange?: (value: number | null) => void;
  /** Runs when a change is finished: a button let go, the field left. */
  onValueCommitted?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** @default 1 */
  step?: number;
  /** A press lands on a multiple of `step`. @default false */
  snapOnStep?: boolean;
  /** Keeps a typed value past `min` or `max`. @default false */
  allowOutOfRange?: boolean;
  /** How the value is written, such as `{ style: 'currency', currency: 'EUR' }`. */
  format?: Intl.NumberFormatOptions;
  /** The locale of the format, such as `'pl-PL'`. */
  locale?: string;
  /** @default false */
  readOnly?: boolean;
  /** @default false */
  disabled?: boolean;
  /** @default 'Increase' */
  incrementLabel?: string;
  /** @default 'Decrease' */
  decrementLabel?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const widths: Record<FieldSize, string> = { sm: 'w-28', md: 'w-34', lg: 'w-40' };
const buttons: Record<FieldSize, { className: string; size: number; icon: number }> = {
  sm: { className: 'size-6', size: 24, icon: 14 },
  md: { className: 'size-8', size: 32, icon: 16 },
  lg: { className: 'size-10', size: 40, icon: 16 },
};
/** A button held down waits this long, then steps this often. */
const holdDelay = 400;
const holdEvery = 60;
/** Changes closer together than this just change: they would never be seen rolling. */
const burst = 200;

// Short, so that the digit that leaves is out of the way of the one that rolls in.
const gone = fade('quick', 'instant').exiting;

function roll(direction: number) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateY: 9 * direction }] },
    100: { opacity: 1, transform: [{ translateY: 0 }], easing: bezier('enter') },
  }).duration(durations.quick);
}

function Stepper({
  label,
  direction,
  size,
  disabled,
  onStep,
  onDone,
}: {
  label: string;
  direction: 1 | -1;
  size: FieldSize;
  disabled: boolean;
  onStep: (direction: 1 | -1) => void;
  onDone: () => void;
}) {
  const sizing = buttons[size];
  const { pressed, hovered, handlers } = usePressState();
  const color = useColor(disabled ? 'disabled-text' : 'text');
  const Icon = direction > 0 ? Plus : Minus;
  const held = useRef<ReturnType<typeof setInterval>>(undefined);
  const stop = () => {
    clearInterval(held.current);
    held.current = undefined;
  };
  // The hold must see the newest value on every tick.
  const step = useRef(onStep);
  const done = useRef(onDone);
  useEffect(() => {
    step.current = onStep;
    done.current = onDone;
  });
  useEffect(() => stop, []);
  // At the limit the button is disabled under the finger, and the hold ends.
  useEffect(() => {
    if (!disabled || held.current === undefined) return;
    stop();
    // The release no longer reaches it, so the value is committed here.
    done.current();
  }, [disabled]);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={touchSlop(sizing.size)}
      {...handlers}
      onPress={() => {
        onStep(direction);
        onDone();
      }}
      delayLongPress={holdDelay}
      onLongPress={() => {
        step.current(direction);
        held.current = setInterval(() => step.current(direction), holdEvery);
      }}
      onPressOut={(event) => {
        handlers.onPressOut?.(event);
        if (held.current !== undefined) onDone();
        stop();
      }}
      className={cn(
        'items-center justify-center rounded-control web:outline-none',
        sizing.className,
        disabled
          ? 'bg-surface-hover/0'
          : pressed
            ? 'bg-surface-pressed'
            : hovered
              ? 'bg-surface-pressed'
              : 'bg-surface-hover',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <Icon size={sizing.icon} color={color} />
    </AnimatedPressable>
  );
}

/** A number typed in, or stepped with the buttons on its sides. */
export function NumberInput({
  className,
  size = 'sm',
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  value: valueProp,
  defaultValue = null,
  onValueChange,
  onValueCommitted,
  min,
  max,
  step = 1,
  snapOnStep = false,
  allowOutOfRange = false,
  format,
  locale,
  readOnly = false,
  disabled: disabledProp = false,
  incrementLabel = 'Increase',
  decrementLabel = 'Decrease',
  onFocus,
  onBlur,
  onChangeText,
  keyboardType,
  style,
  ref,
  'aria-label': ariaLabel,
  accessibilityLabel,
  accessibilityHint,
  ...props
}: NumberInputProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const [focused, setFocused] = useState(false);
  // What is being typed; `null` when the field shows the value.
  const [draft, setDraft] = useState<string | null>(null);
  // How the next value comes in: it rolls after a step, fades in when the app
  // changes it, and just changes while a button is held or a value is typed.
  const [motion, setMotion] = useState({ direction: 0, burst: false, at: 0 });
  const inSheet = useBottomSheetInternal(true) !== null;
  const reduced = useReducedMotion();
  const control = useFieldControl({
    name: ariaLabel ?? accessibilityLabel ?? readText(label),
    hint: accessibilityHint ?? fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading } = control;
  const accent = useColor('accent');
  const ink = useColor(disabled ? 'disabled-text' : 'text');
  const placeholder = useColor(disabled ? 'disabled-text' : 'text-muted');
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const sizing = fieldSizes[size];
  const { fontSize } = textStyles[sizing.text];
  const text = formatNumber(value, locale, format);
  const shown = draft ?? text;
  const atMin = value !== null && min !== undefined && value <= min;
  const atMax = value !== null && max !== undefined && value >= max;

  // The newest value, for a button held down and for the commit after it.
  const latest = useRef(value);
  // A parent may answer a change with another value, or keep the one it has, so
  // every change is looked at again once it has been rendered.
  const [changes, setChanges] = useState(0);
  // The commit that waits for that, and whether it is also said out loud.
  const owed = useRef<{ say: boolean }>(undefined);
  const settle = useRef(() => {});
  useEffect(() => {
    settle.current = () => {
      const commit = owed.current;
      if (!commit) return;
      owed.current = undefined;
      onValueCommitted?.(latest.current);
      if (commit.say) {
        AccessibilityInfo.announceForAccessibility(formatNumber(latest.current, locale, format));
      }
    };
  });
  useEffect(() => {
    latest.current = value;
    settle.current();
  }, [value, changes]);
  // The press that commits may be the one that takes the field away.
  useEffect(() => () => settle.current(), []);

  const change = (next: number | null) => {
    latest.current = next;
    setValue(next);
    setChanges((count) => count + 1);
  };
  const stepBy = (direction: 1 | -1) => {
    const current = latest.current;
    const next = stepped(current, direction, { step, snap: snapOnStep, min, max });
    if (next === current) return;
    const now = Date.now();
    setMotion((before) => ({ direction, burst: now - before.at < burst, at: now }));
    setDraft(null);
    change(next);
  };
  const commit = (say: boolean) => {
    owed.current = { say };
    setChanges((count) => count + 1);
  };

  const whole = Number.isInteger(step) && (min ?? -1) >= 0;
  const entering = motion.burst
    ? undefined
    : reduced || motion.direction === 0
      ? fade('quick').entering
      : roll(motion.direction);
  // The press leaves a screen reader on the button, so it hears the value.
  const button = { size, onStep: stepBy, onDone: () => commit(true) };

  return (
    <FieldFrame
      className={cn(widths[size], 'max-w-full', className)}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <FieldBox
        size={size}
        focused={focused}
        invalid={control.invalid}
        disabled={disabled}
        accessible={false}
        onPress={() => input.current?.focus()}
        // With the border, the buttons are 4px from the edge of the pill.
        className={cn('gap-0 px-[3px]', disabled && 'border-transparent')}
      >
        <Stepper
          {...button}
          label={decrementLabel}
          direction={-1}
          disabled={disabled || readOnly || atMin}
        />
        <View className="min-w-0 flex-1 self-stretch">
          <Input
            disableFullscreenUI
            ref={input}
            {...props}
            value={shown}
            editable={!disabled && !readOnly}
            keyboardType={
              keyboardType ??
              (whole
                ? 'number-pad'
                : (min ?? -1) >= 0
                  ? 'decimal-pad'
                  : Platform.OS === 'ios'
                    ? 'numbers-and-punctuation'
                    : 'numeric')
            }
            textAlign="center"
            onChangeText={(typed) => {
              setDraft(typed);
              setMotion({ direction: 0, burst: true, at: 0 });
              const parsed = parseNumber(typed, locale, format);
              change(parsed);
              onChangeText?.(typed);
            }}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              if (draft !== null) {
                const current = latest.current;
                const next =
                  current === null || allowOutOfRange ? current : clamp(current, { min, max });
                if (next !== current) change(next);
                setDraft(null);
                commit(false);
              }
              onBlur?.(event);
            }}
            aria-label={control.label}
            aria-disabled={disabled}
            aria-busy={loading}
            accessibilityHint={control.hint}
            accessibilityValue={{ text: shown }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(event) => {
              if (disabled || readOnly) return;
              stepBy(event.nativeEvent.actionName === 'increment' ? 1 : -1);
              commit(true);
            }}
            placeholderTextColor={placeholder}
            selectionColor={accent}
            cursorColor={accent}
            className="flex-1 p-0 font-sans-semibold web:outline-none"
            style={[
              {
                fontSize,
                includeFontPadding: false,
                // While it is not typed in, the text over it draws the value,
                // so that it can roll.
                color: focused ? ink : unseen,
              },
              style,
            ]}
          />
          <View
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            pointerEvents="none"
            className="absolute inset-0 overflow-hidden"
            style={{ opacity: focused ? 0 : 1 }}
          >
            <LayoutAnimationConfig skipEntering>
              {shown === '' ? null : (
                <AnimatedView
                  key={shown}
                  entering={entering}
                  exiting={gone}
                  className="absolute inset-0 items-center justify-center"
                >
                  <Text
                    testID="number-value"
                    numberOfLines={1}
                    className="font-sans-semibold"
                    style={{ fontSize, lineHeight: undefined, color: ink }}
                  >
                    {shown}
                  </Text>
                </AnimatedView>
              )}
            </LayoutAnimationConfig>
          </View>
        </View>
        <Stepper
          {...button}
          label={incrementLabel}
          direction={1}
          disabled={disabled || readOnly || atMax}
        />
        <LoadingLine loading={loading} label={loadingLabel} />
      </FieldBox>
    </FieldFrame>
  );
}
