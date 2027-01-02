import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
  type Ref,
} from 'react';
import { BottomSheetTextInput, useBottomSheetInternal } from '@gorhom/bottom-sheet';
import { AccessibilityInfo, Platform, TextInput, View, type ViewProps } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { stateTransition, timing } from '../../../lib/motion';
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

/** Every minute of an hour, for a time that is typed. */
const everyMinute = minuteList(1);
const halfDay = 12 * 60;

export type TimePickerMode = 'wheel' | 'typed' | 'slots';

export type TimeSlotOption = string | { value: string; disabled?: boolean };

export interface TimeOptions extends TimeLimits {
  /** @default 'wheel' */
  mode?: TimePickerMode;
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
  ref?: Ref<ComponentRef<typeof View>>;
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
  limits,
  labels,
  disabled,
}: {
  minutes: number;
  onChange: (minutes: number) => void;
  limits: TimeLimits;
  labels: TimeLabels;
  disabled: boolean;
}) {
  const late = minutes >= halfDay;
  // The time closest to this one in the morning or after it; `null` if that half has none.
  const within = (pm: boolean) => {
    const half: TimeLimits = {
      ...limits,
      isTimeDisabled: (time) => time >= '12:00' !== pm || (limits.isTimeDisabled?.(time) ?? false),
    };
    const near = nearestAllowed((minutes % halfDay) + (pm ? halfDay : 0), half, everyMinute);
    return isAllowed(near, half) ? near : null;
  };
  const am = within(false);
  const pm = within(true);

  return (
    <ToggleGroup
      aria-label={labels.period}
      size="md"
      className="self-center"
      disabled={disabled}
      value={[late ? 'pm' : 'am']}
      onValueChange={(next) => {
        const to = next[0];
        const at = to === 'pm' ? pm : am;
        if (to && (to === 'pm') !== late && at !== null) onChange(at);
      }}
    >
      <Toggle value="am" disabled={am === null}>
        AM
      </Toggle>
      <Toggle value="pm" disabled={pm === null}>
        PM
      </Toggle>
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
  highest,
  disabled,
  readOnly,
  onType,
  onDone,
  inputRef,
}: {
  label: string;
  /** The two digits shown; empty while nothing is picked. */
  part: string;
  /** The highest digit that two digits can start with. */
  highest: number;
  disabled: boolean;
  readOnly: boolean;
  /** `done`: no more digits are coming. Answers whether the time was taken. */
  onType: (digits: string, done: boolean) => boolean;
  onDone: () => void;
  inputRef: RefObject<ComponentRef<typeof TextInput> | null>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const inSheet = useBottomSheetInternal(true) !== null;
  const Input = inSheet && Platform.OS !== 'web' ? SheetInput : TextInput;
  const ink = useColor(disabled ? 'disabled-text' : focused ? 'accent' : 'text');
  const faint = useColor('text-subtle');
  // A digit that was not taken and still waits for the one after it.
  const waiting = useRef<string | null>(null);
  // Digits that did not come from the typing here fade in.
  const own = useRef(part);
  const opacity = useSharedValue(1);
  const faded = useAnimatedStyle(() => ({ opacity: opacity.value }));
  useEffect(() => {
    if (own.current === part) return;
    own.current = part;
    opacity.set(0.2);
    opacity.set(withTiming(1, timing('quick')));
  }, [part, opacity]);

  return (
    <View className="items-center gap-1.5">
      <AnimatedView
        className={cn(
          'h-18 w-21 justify-center rounded-control',
          disabled ? 'bg-disabled-bg' : focused ? 'bg-accent-soft' : 'bg-row',
        )}
        style={stateTransition(['backgroundColor'])}
      >
        <AnimatedView className="h-full" style={faded}>
          <Input
            disableFullscreenUI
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
              const left = waiting.current;
              waiting.current = null;
              if (left !== null) onType(left, true);
            }}
            onChangeText={(typed) => {
              let entered = typed.replace(/\D/g, '');
              // The first digit after the focus starts afresh. The view selects what is
              // there, but not what arrived with the focus, such as the 00 of a new time.
              if (draft === null && part && entered.length > part.length) {
                if (entered.startsWith(part)) entered = entered.slice(part.length);
                else if (entered.endsWith(part)) entered = entered.slice(0, -part.length);
              }
              const digits = entered.slice(-2);
              waiting.current = null;
              setDraft(digits);
              if (digits === '') return;
              // Such as a 9 for the hour: nothing can follow it.
              const done = digits.length === 2 || Number(digits) > highest;
              own.current = two(Number(digits));
              if (!onType(digits, done) && !done) waiting.current = digits;
              if (done) {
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

  // A typed time is taken if it may be picked; once the typing is over, the
  // closest one that may be is taken in its place.
  const take = (wanted: number, done: boolean) => {
    let next = wanted;
    if (!isAllowed(next, limits)) {
      if (!done) return false;
      // On a 12-hour clock the other half of the day may have what was typed.
      const other = (wanted + halfDay) % (2 * halfDay);
      next = h12 && isAllowed(other, limits) ? other : nearestAllowed(wanted, limits, everyMinute);
      if (!isAllowed(next, limits)) return false;
      AccessibilityInfo.announceForAccessibility(formatTime(next, cycle));
    }
    onChange(next);
    return true;
  };
  const typeHour = (digits: string, done: boolean) => {
    const typed = Number(digits);
    // A lone zero of a 12-hour clock is only the start of 01 to 09.
    if (h12 && typed === 0 && digits.length === 1) return true;
    const next = h12 ? (Math.min(typed, 12) % 12) + (late ? 12 : 0) : Math.min(typed, 23);
    return take(next * 60 + (minute ?? 0), done);
  };
  const typeMinute = (digits: string, done: boolean) =>
    take((hour ?? 0) * 60 + Math.min(Number(digits), 59), done);

  return (
    <View className="items-center gap-4">
      <View className="flex-row items-start gap-2" style={{ direction: 'ltr' }}>
        <Box
          label={labels.hour}
          part={hour === null ? '' : h12 ? two(((hour + 11) % 12) + 1) : two(hour)}
          inputRef={hourInput}
          highest={h12 ? 1 : 2}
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
          highest={5}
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
          limits={limits}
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
  mode = 'wheel',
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
  style,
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
    step: minuteStep ?? (mode === 'slots' ? 30 : 5),
    cycle,
    labels,
    disabled,
    readOnly,
  };
  const body =
    mode === 'wheel' ? (
      <Wheel {...panel} />
    ) : mode === 'typed' ? (
      <Typed {...panel} presets={presets} />
    ) : (
      <Slots {...panel} slots={slots} />
    );
  const framed = present(label) || present(helper) || present(error);
  const content = (
    <View
      {...props}
      style={framed ? undefined : style}
      className={cn(
        'self-center p-4',
        variant === 'card' && 'rounded-xl bg-surface-raised shadow-elevation-2',
        className,
      )}
    >
      {body}
    </View>
  );

  if (!framed) return content;
  return (
    <FieldFrame style={style} label={label} helper={helper} error={error} disabled={disabled}>
      {content}
    </FieldFrame>
  );
}
