import { useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { Platform, TextInput, View, type ViewProps } from 'react-native';
import { withUniwind } from 'uniwind';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { textStyles } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { usePressState } from '../button/use-press-state';
import { FieldFrame } from '../field/field-frame';
import { Toggle } from '../toggle/toggle';
import { ToggleGroup } from '../toggle/toggle-group';
import { withDefaults, type TimeLabels } from './labels';
import {
  cycleOf,
  formatTime,
  fromMinutes,
  isAllowed,
  minuteList,
  nearestAllowed,
  toMinutes,
  two,
  type HourCycle,
  type TimeLimits,
} from './time';
import { WheelColon, WheelColumn } from './time-wheel';

const SheetInput = withUniwind(BottomSheetTextInput) as unknown as typeof TextInput;

export type TimePickerType = 'wheel' | 'typed' | 'slots';

export type TimeSlotOption = string | { value: string; disabled?: boolean };

export interface TimeOptions extends TimeLimits {
  /** @default 'wheel' */
  type?: TimePickerType;
  /** The first time that can be picked. Later than `max`, the two run over midnight. */
  min?: string;
  max?: string;
  /** Refuses single times. */
  isTimeDisabled?: (time: string) => boolean;
  /** Between the minutes of the wheel and between slots. @default 5, or 30 for slots */
  minuteStep?: number;
  /** @default that of the locale */
  hourCycle?: HourCycle;
  /** @default the device's */
  locale?: string;
  /** The times of `slots`, in place of one every `minuteStep`. */
  slots?: readonly TimeSlotOption[];
  /** The times offered under `typed`. @default ['09:00', '12:00', '18:00'] */
  presets?: readonly string[];
  /** Replaces the built-in words, for translation. */
  labels?: Partial<TimeLabels>;
}

export interface TimePickerProps extends Omit<ViewProps, 'children'>, TimeOptions {
  className?: string;
  /** `'HH:mm'`, or `null`. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** `card` is a panel of its own; `plain` sits in another one. @default 'card' */
  variant?: 'card' | 'plain';
  label?: ReactNode;
  helper?: ReactNode;
  error?: ReactNode;
  /** @default false */
  disabled?: boolean;
  /** @default false */
  readOnly?: boolean;
}

interface PanelProps {
  value: number | null;
  onChange: (minutes: number) => void;
  limits: TimeLimits;
  step: number;
  cycle: HourCycle;
  labels: TimeLabels;
  disabled: boolean;
  readOnly: boolean;
}

/** AM or PM, under the typed boxes. */
function Period({
  minutes,
  onChange,
  labels,
  disabled,
}: {
  minutes: number;
  onChange: (minutes: number) => void;
  labels: TimeLabels;
  disabled: boolean;
}) {
  const late = minutes >= 12 * 60;
  return (
    <ToggleGroup
      aria-label={labels.period}
      size="md"
      className="self-center"
      disabled={disabled}
      value={[late ? 'pm' : 'am']}
      onValueChange={(next) => {
        const to = next[0];
        if (to && (to === 'pm') !== late) onChange(minutes + (late ? -12 : 12) * 60);
      }}
    >
      <Toggle value="am">AM</Toggle>
      <Toggle value="pm">PM</Toggle>
    </ToggleGroup>
  );
}

function Wheel({ value, onChange, limits, step, cycle, labels, disabled, readOnly }: PanelProps) {
  const list = minuteList(step, value === null ? [] : [value % 60]);
  const now = new Date();
  // Where it stands while nothing is picked.
  // On one of the minutes of the wheel, or it would show one and count another.
  const [start] = useState(() => {
    const minute = Math.max(...list.filter((each) => each <= now.getMinutes()), 0);
    return nearestAllowed(now.getHours() * 60 + minute, limits, list);
  });
  const shown = value ?? start;
  const hour = Math.floor(shown / 60);
  const minute = shown % 60;
  const h12 = cycle === 'h12';
  const late = hour >= 12;
  const locked = disabled || readOnly;
  const pick = (next: number) => {
    if (!locked) onChange(nearestAllowed(next, limits, list));
  };

  const hours = Array.from({ length: h12 ? 12 : 24 }, (_, index) => {
    const at = h12 ? index + (late ? 12 : 0) : index;
    return {
      value: at,
      label: h12 ? String(index === 0 ? 12 : index) : two(index),
      disabled: !list.some((each) => isAllowed(at * 60 + each, limits)),
    };
  });
  const minutes = list.map((each) => ({
    value: each,
    label: two(each),
    disabled: !isAllowed(hour * 60 + each, limits),
  }));

  return (
    <View className="w-60 flex-row self-center" style={{ direction: 'ltr' }}>
      <WheelColumn
        label={labels.hour}
        items={hours}
        value={hour}
        edge="start"
        disabled={locked}
        onChange={(next) => pick(next * 60 + minute)}
      />
      <WheelColon disabled={locked} />
      <WheelColumn
        label={labels.minute}
        items={minutes}
        value={minute}
        {...(!h12 && { edge: 'end' as const })}
        disabled={locked}
        onChange={(next) => pick(hour * 60 + next)}
      />
      {h12 ? (
        <WheelColumn
          label={labels.period}
          items={['AM', 'PM'].map((name, index) => ({
            value: index,
            label: name,
            disabled: false,
          }))}
          value={late ? 1 : 0}
          loop={false}
          edge="end"
          disabled={locked}
          onChange={(next) => pick(((hour % 12) + next * 12) * 60 + minute)}
        />
      ) : null}
    </View>
  );
}

function Box({
  label,
  part,
  disabled,
  readOnly,
  onType,
  onDone,
  inputRef,
}: {
  label: string;
  /** The two digits shown; empty while nothing is picked. */
  part: string;
  disabled: boolean;
  readOnly: boolean;
  onType: (digits: string) => void;
  onDone: () => void;
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const inSheet = useBottomSheetInternal(true) !== null;
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const ink = useColor(disabled ? 'disabled-text' : focused ? 'accent' : 'text');
  const faint = useColor('text-subtle');

  return (
    <View className="items-center gap-1.5">
      <AnimatedView
        className={cn(
          'h-18 w-21 justify-center rounded-control',
          disabled ? 'bg-disabled-bg' : focused ? 'bg-accent-soft' : 'bg-row',
        )}
        style={stateTransition(['backgroundColor'])}
      >
        <Input
          ref={inputRef}
          aria-label={label}
          aria-disabled={disabled}
          editable={!disabled && !readOnly}
          keyboardType="number-pad"
          selectTextOnFocus
          textAlign="center"
          value={draft ?? part}
          placeholder="––"
          placeholderTextColor={faint}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setDraft(null);
          }}
          onChangeText={(typed) => {
            const digits = typed.replace(/\D/g, '').slice(-2);
            setDraft(digits);
            if (digits !== '') onType(digits);
            if (digits.length === 2) {
              setDraft(null);
              onDone();
            }
          }}
          className="h-full p-0 font-sans-semibold web:outline-none"
          style={{
            fontSize: textStyles['display-xs'].fontSize,
            color: ink,
            includeFontPadding: false,
            fontVariant: ['tabular-nums'],
          }}
        />
      </AnimatedView>
      <Text size="xs" tone={disabled ? 'disabled' : 'muted'} aria-hidden>
        {label}
      </Text>
    </View>
  );
}

function Chip({
  text,
  selected,
  disabled,
  onPress,
  className,
}: {
  text: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
  className?: string;
}) {
  const { pressed, hovered, handlers } = usePressState();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      aria-selected={selected}
      aria-disabled={disabled}
      disabled={disabled}
      hitSlop={{ top: 2, bottom: 2 }}
      {...handlers}
      onPress={onPress}
      className={cn(
        'h-10 items-center justify-center rounded-control px-3 web:outline-none',
        disabled
          ? selected
            ? 'bg-row-hover'
            : 'bg-row'
          : selected
            ? 'bg-accent'
            : pressed || hovered
              ? 'bg-row-hover'
              : 'bg-row',
        className,
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <Text
        size="sm"
        className={cn(
          'text-label-sm',
          disabled ? 'text-disabled-text' : selected ? 'text-on-accent' : 'text-text',
        )}
        maxFontSizeMultiplier={1.4}
        // A time is one word, however wide the font.
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {text}
      </Text>
    </AnimatedPressable>
  );
}

function Typed({
  value,
  onChange,
  limits,
  cycle,
  labels,
  presets,
  disabled,
  readOnly,
}: PanelProps & { presets: readonly string[] }) {
  const hourInput = useRef<ComponentRef<typeof TextInput>>(null);
  const minuteInput = useRef<ComponentRef<typeof TextInput>>(null);
  const h12 = cycle === 'h12';
  const hour = value === null ? null : Math.floor(value / 60);
  const minute = value === null ? null : value % 60;
  const late = (hour ?? 0) >= 12;

  const typeHour = (digits: string) => {
    const typed = Number(digits);
    const next = h12 ? (Math.min(typed, 12) % 12) + (late ? 12 : 0) : Math.min(typed, 23);
    onChange(next * 60 + (minute ?? 0));
  };
  const typeMinute = (digits: string) => onChange((hour ?? 0) * 60 + Math.min(Number(digits), 59));

  return (
    <View className="items-center gap-4">
      <View className="flex-row items-start gap-2" style={{ direction: 'ltr' }}>
        <Box
          label={labels.hour}
          part={hour === null ? '' : h12 ? two(((hour + 11) % 12) + 1) : two(hour)}
          inputRef={hourInput}
          disabled={disabled}
          readOnly={readOnly}
          onType={typeHour}
          onDone={() => minuteInput.current?.focus()}
        />
        <View aria-hidden className="h-18 justify-center">
          <Text className="text-display-xs text-text-subtle">:</Text>
        </View>
        <Box
          label={labels.minute}
          part={minute === null ? '' : two(minute)}
          inputRef={minuteInput}
          disabled={disabled}
          readOnly={readOnly}
          onType={typeMinute}
          onDone={() => minuteInput.current?.blur()}
        />
      </View>
      {h12 ? (
        <Period
          minutes={value ?? 0}
          onChange={onChange}
          labels={labels}
          disabled={disabled || readOnly}
        />
      ) : null}
      {presets.length > 0 ? (
        <View
          role="group"
          aria-label={labels.presets}
          className="flex-row flex-wrap justify-center gap-1.5"
        >
          {presets.map((preset) => {
            const at = toMinutes(preset);
            if (at === null) return null;
            return (
              <Chip
                key={preset}
                className="min-w-16"
                text={formatTime(at, cycle)}
                selected={at === value}
                disabled={disabled || readOnly || !isAllowed(at, limits)}
                onPress={() => onChange(at)}
              />
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function Slots({
  value,
  onChange,
  limits,
  step,
  cycle,
  labels,
  slots,
  disabled,
  readOnly,
}: PanelProps & { slots: readonly TimeSlotOption[] | undefined }) {
  const offered =
    slots?.map((slot) =>
      typeof slot === 'string'
        ? { at: toMinutes(slot), disabled: false }
        : { at: toMinutes(slot.value), disabled: slot.disabled ?? false },
    ) ??
    Array.from({ length: Math.ceil((24 * 60) / step) }, (_, index) => ({
      at: index * step,
      disabled: false,
    })).filter((slot) => isAllowed(slot.at, { min: limits.min, max: limits.max }));
  const list = offered.filter(
    (slot): slot is { at: number; disabled: boolean } => slot.at !== null,
  );

  if (list.length === 0) {
    return (
      <Text size="sm" tone="muted" className="w-60 self-center py-2 text-center">
        {labels.noSlots}
      </Text>
    );
  }

  return (
    <View
      role="group"
      aria-label={labels.slots}
      className="w-67 flex-row flex-wrap gap-2 self-center"
    >
      {list.map((slot) => (
        <Chip
          key={slot.at}
          // Three to a row.
          className="w-21 px-1"
          text={formatTime(slot.at, cycle)}
          selected={slot.at === value}
          disabled={disabled || slot.disabled || !isAllowed(slot.at, limits)}
          onPress={() => {
            if (!readOnly) onChange(slot.at);
          }}
        />
      ))}
    </View>
  );
}

/** A panel that picks a time of day, with a wheel, by typing or from a list. */
export function TimePicker({
  type = 'wheel',
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isTimeDisabled,
  minuteStep,
  hourCycle,
  locale,
  slots,
  presets = ['09:00', '12:00', '18:00'],
  labels: ownLabels,
  variant = 'card',
  label,
  helper,
  error,
  disabled = false,
  readOnly = false,
  className,
  ...props
}: TimePickerProps) {
  const [value, setValue] = useControllableState<string | null>(
    valueProp,
    defaultValue,
    onValueChange,
  );
  const labels = withDefaults(ownLabels);
  const cycle = hourCycle ?? cycleOf(locale);
  const panel: PanelProps = {
    value: toMinutes(value),
    onChange: (next) => setValue(fromMinutes(next)),
    limits: { min, max, isTimeDisabled },
    step: minuteStep ?? (type === 'slots' ? 30 : 5),
    cycle,
    labels,
    disabled,
    readOnly,
  };
  const body =
    type === 'wheel' ? (
      <Wheel {...panel} />
    ) : type === 'typed' ? (
      <Typed {...panel} presets={presets} />
    ) : (
      <Slots {...panel} slots={slots} />
    );
  const content = (
    <View
      {...props}
      className={cn(
        'self-center p-4',
        variant === 'card' && 'rounded-xl bg-surface-raised shadow-elevation-2',
        className,
      )}
    >
      {body}
    </View>
  );

  if (!present(label) && !present(helper) && !present(error)) return content;
  return (
    <FieldFrame label={label} helper={helper} error={error} disabled={disabled}>
      {content}
    </FieldFrame>
  );
}
