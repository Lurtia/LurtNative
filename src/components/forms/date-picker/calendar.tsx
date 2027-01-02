import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState, type ComponentRef, type Ref } from 'react';
import { I18nManager, View, type ViewProps } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Keyframe, LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { bezier, fade, moveTransition, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations } from '../../../theme/tokens';
import { useLiveRegion } from '../../../lib/use-announcement';
import { Text } from '../../typography/text';
import { Button } from '../button/button';
import { IconButton } from '../button/icon-button';
import { usePressState } from '../button/use-press-state';
import { firstOfMonth, fromDay, monthOf, runsOver, toDay, weeksOf } from './dates';
import {
  withDefaults,
  type DatePickerLabels,
  type DateRangeSelection,
  type Weekday,
} from './types';

/** What the calendar of a single date and of a range share. */
export interface CalendarOptions {
  /** Any day of the month shown. */
  month?: Date;
  /** The month shown at first; without it, that of the value, or of today. */
  defaultMonth?: Date;
  /** Called with the first day of the month the calendar goes to. */
  onMonthChange?: (month: Date) => void;
  /** The first day that can be picked. */
  min?: Date;
  /** The last day that can be picked. */
  max?: Date;
  /** Refuses single days, such as weekends. A range cannot run over one. */
  isDateDisabled?: (date: Date) => boolean;
  /** The first day of a week: 0 for Sunday to 6 for Saturday. @default 1 */
  weekStartsOn?: Weekday;
  /** A BCP 47 tag, for names and digits. @default the device's */
  locale?: string;
  /** Replaces the built-in words, for translation. */
  labels?: Partial<DatePickerLabels>;
  /** The day ringed as today. @default the current date */
  today?: Date;
}

export interface CalendarBaseProps extends Omit<ViewProps, 'children'>, CalendarOptions {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** `card` is a panel of its own; `plain` sits in another one. @default 'card' */
  variant?: 'card' | 'plain';
  /** Picks nothing. @default false */
  disabled?: boolean;
  /** Shows the value and lets the months be looked through. @default false */
  readOnly?: boolean;
}

export interface SingleCalendarProps extends CalendarBaseProps {
  /** @default 'single' */
  mode?: 'single';
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date) => void;
  confirm?: never;
  onCancel?: never;
  allowUnavailableInRange?: never;
}

export interface RangeCalendarProps extends CalendarBaseProps {
  mode: 'range';
  value?: DateRangeSelection | null;
  defaultValue?: DateRangeSelection | null;
  /**
   * Called with the first day, `end` still `null`, and again with both. With
   * `confirm` it is called only by Apply, with both.
   */
  onValueChange?: (value: DateRangeSelection) => void;
  /** Adds the footer: the count of days, Cancel and Apply. @default false */
  confirm?: boolean;
  /** Called by Cancel, after the calendar has gone back to the value. */
  onCancel?: () => void;
  /** Lets a range run over days that `isDateDisabled` refuses. @default false */
  allowUnavailableInRange?: boolean;
}

export type CalendarProps = SingleCalendarProps | RangeCalendarProps;

interface Picked {
  start: number | null;
  end: number | null;
}

const cell = 40;
const rowHeight = 44;
const width = cell * 7;

function picked(value: Date | DateRangeSelection | null | undefined): Picked {
  if (value && !(value instanceof Date)) {
    const start = toDay(value.start);
    return start === null ? { start, end: null } : { start, end: toDay(value.end) };
  }
  const day = toDay(value);
  return { start: day, end: null };
}

/** The new month comes once the old one is gone: two are not read over each other. */
const leaving = fade('quick', 'instant').exiting;
const arriving = fade('quick').entering.delay(durations.instant);

/** The new month comes from the side it was on. */
function slide(direction: number) {
  const from = (I18nManager.isRTL ? -1 : 1) * direction * 32;
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateX: from }] },
    100: { opacity: 1, transform: [{ translateX: 0 }], easing: bezier('emphasized') },
  })
    .duration(durations.base)
    .delay(durations.instant);
}

function Day({
  day,
  label,
  name,
  outside,
  today,
  selected,
  inside,
  capStart,
  capEnd,
  disabled,
  onPress,
}: {
  day: number;
  label: string;
  name: string;
  outside: boolean;
  today: boolean;
  selected: boolean;
  inside: boolean;
  capStart: boolean;
  capEnd: boolean;
  disabled: boolean;
  onPress: (day: number) => void;
}) {
  const { pressed, hovered, handlers } = usePressState();
  const active = (pressed || hovered) && !disabled;

  return (
    <View style={{ width: cell, height: rowHeight }} className="justify-center">
      {/* The band of a range, under the days. */}
      <AnimatedView
        pointerEvents="none"
        className={cn(
          'absolute inset-x-0 bg-accent-soft',
          capStart && 'rounded-s-control',
          capEnd && 'rounded-e-control',
        )}
        style={[{ height: cell, opacity: inside ? 1 : 0 }, stateTransition(['opacity'])]}
      />
      <AnimatedPressable
        accessibilityRole="button"
        aria-label={name}
        accessibilityState={{ selected, disabled }}
        aria-selected={selected}
        aria-disabled={disabled}
        disabled={disabled}
        hitSlop={{ top: 2, bottom: 2 }}
        {...handlers}
        onPress={() => onPress(day)}
        className={cn(
          'items-center justify-center rounded-full border-2 web:outline-none',
          selected
            ? disabled
              ? 'border-disabled-bg bg-disabled-bg'
              : 'border-accent bg-accent'
            : cn(
                today ? 'border-accent' : 'border-accent/0',
                active ? 'bg-surface-hover' : 'bg-surface-hover/0',
              ),
        )}
        style={[
          { width: cell, height: cell },
          stateTransition(['backgroundColor', 'borderColor'], pressed),
        ]}
      >
        <Text
          size="md"
          className={cn(
            today || selected ? 'text-body-md-semibold' : 'text-body-md-medium',
            disabled
              ? 'text-disabled-text'
              : selected
                ? 'text-on-accent'
                : today || inside
                  ? 'text-accent'
                  : outside
                    ? 'text-text-subtle'
                    : 'text-text',
          )}
          maxFontSizeMultiplier={1.4}
        >
          {label}
        </Text>
      </AnimatedPressable>
    </View>
  );
}

/** A month of days to pick a date, or a range, from. */
export function Calendar(props: CalendarProps) {
  const {
    mode = 'single',
    value: valueProp,
    defaultValue,
    onValueChange,
    confirm = false,
    onCancel,
    allowUnavailableInRange = false,
    month: monthProp,
    defaultMonth,
    onMonthChange,
    min,
    max,
    isDateDisabled,
    weekStartsOn = 1,
    locale,
    labels: ownLabels,
    today: todayProp,
    variant = 'card',
    disabled = false,
    readOnly = false,
    className,
    ...view
  } = props;
  const range = mode === 'range';
  const labels = withDefaults(ownLabels);
  const [value, setValue] = useControllableState<Date | DateRangeSelection | null>(
    valueProp,
    defaultValue ?? null,
    undefined,
  );
  const reduced = useReducedMotion();
  const today = toDay(todayProp) ?? toDay(new Date())!;

  const emit = onValueChange as ((next: Date | DateRangeSelection) => void) | undefined;
  // With a footer the range is a draft until Apply.
  const [draft, setDraft] = useState<Picked | null>(null);
  const committed = picked(value);
  const [known, setKnown] = useState(`${committed.start}:${committed.end}`);
  if (known !== `${committed.start}:${committed.end}`) {
    setKnown(`${committed.start}:${committed.end}`);
    setDraft(null);
  }
  const { start, end } = draft ?? committed;

  const [month, setMonth] = useControllableState<number>(
    toDay(monthProp) === null ? undefined : monthOf(toDay(monthProp)!),
    monthOf(toDay(defaultMonth) ?? committed.start ?? today),
    (next) => onMonthChange?.(fromDay(firstOfMonth(next))),
  );
  const [direction, setDirection] = useState(0);
  const go = (step: number) => {
    setDirection(step);
    setMonth(month + step);
  };

  const minDay = toDay(min);
  const maxDay = toDay(max);
  const refused = isDateDisabled ? (day: number) => isDateDisabled(fromDay(day)) : undefined;
  const unavailable = (day: number) =>
    disabled ||
    (minDay !== null && day < minDay) ||
    (maxDay !== null && day > maxDay) ||
    Boolean(refused?.(day));

  const select = (day: number) => {
    if (readOnly) return;
    if (monthOf(day) !== month) {
      setDirection(monthOf(day) > month ? 1 : -1);
      setMonth(monthOf(day));
    }
    if (!range) {
      setValue(fromDay(day));
      emit?.(fromDay(day));
      return;
    }
    const open = start !== null && end === null;
    const blocked = open && !allowUnavailableInRange && runsOver(start, day, refused);
    const next: Picked =
      open && !blocked
        ? { start: Math.min(start, day), end: Math.max(start, day) }
        : { start: day, end: null };
    const result = {
      start: fromDay(next.start!),
      end: next.end === null ? null : fromDay(next.end),
    };
    if (confirm) {
      setDraft(next);
      return;
    }
    setValue(result);
    emit?.(result);
  };

  const formatter = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, options);
  const title = formatter({ month: 'long', year: 'numeric' }).format(fromDay(firstOfMonth(month)));
  const weekday = formatter({ weekday: 'short' });
  useLiveRegion(title, false);
  const number = new Intl.NumberFormat(locale);
  const full = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const weeks = weeksOf(month, weekStartsOn);
  const low = start === null ? null : Math.min(start, end ?? start);
  const high = start === null ? null : Math.max(start, end ?? start);

  const swipe = Gesture.Pan()
    .withTestId('calendar-swipe')
    .enabled(!disabled)
    .runOnJS(true)
    // Across it turns the month; a tap picks, and up and down scrolls.
    .activeOffsetX([-16, 16])
    .failOffsetY([-12, 12])
    .onEnd((event, success) => {
      if (!success || Math.abs(event.translationX) < 40) return;
      const forward = event.translationX < 0 !== I18nManager.isRTL;
      go(forward ? 1 : -1);
    });

  return (
    <View
      {...view}
      className={cn(
        'self-center p-4',
        variant === 'card' && 'rounded-xl bg-surface-raised shadow-elevation-2',
        className,
      )}
    >
      <View className="flex-row items-center justify-between" style={{ width }}>
        <IconButton
          aria-label={labels.previousMonth}
          variant="ghost"
          size="md"
          disabled={disabled}
          onPress={() => go(-1)}
        >
          {I18nManager.isRTL ? <ChevronRight /> : <ChevronLeft />}
        </IconButton>
        <View className="h-10 flex-1">
          <LayoutAnimationConfig skipEntering>
            <AnimatedView
              key={month}
              entering={arriving}
              exiting={leaving}
              className="absolute inset-0 items-center justify-center"
            >
              <Text
                size="lg"
                accessibilityRole="header"
                accessibilityLiveRegion="polite"
                className="text-label-lg"
                numberOfLines={1}
                maxFontSizeMultiplier={1.4}
              >
                {title}
              </Text>
            </AnimatedView>
          </LayoutAnimationConfig>
        </View>
        <IconButton
          aria-label={labels.nextMonth}
          variant="ghost"
          size="md"
          disabled={disabled}
          onPress={() => go(1)}
        >
          {I18nManager.isRTL ? <ChevronLeft /> : <ChevronRight />}
        </IconButton>
      </View>

      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        className="flex-row py-2"
        style={{ width }}
      >
        {weeks[0]!.map((day) => (
          <Text
            key={day}
            size="xs"
            tone="muted"
            numberOfLines={1}
            className="text-center text-label-xs"
            style={{ width: cell }}
            maxFontSizeMultiplier={1.4}
          >
            {weekday.format(fromDay(day)).slice(0, 2)}
          </Text>
        ))}
      </View>

      <GestureDetector gesture={swipe}>
        {/* As high as the month needs, and it eases from one to the next. */}
        <AnimatedView
          collapsable={false}
          className="overflow-hidden"
          style={[
            { width, height: weeks.length * rowHeight },
            moveTransition(['height'], 'base', reduced),
          ]}
        >
          <LayoutAnimationConfig skipEntering>
            <AnimatedView
              key={month}
              entering={direction === 0 || reduced ? arriving : slide(direction)}
              exiting={leaving}
              className="absolute start-0 top-0"
              style={{ width }}
            >
              {weeks.map((week) => (
                <View key={week[0]} className="flex-row">
                  {week.map((day, index) => {
                    const inside =
                      range &&
                      low !== null &&
                      high !== null &&
                      low !== high &&
                      day >= low &&
                      day <= high;
                    const selected = day === start || day === end;
                    const about = [
                      full.format(fromDay(day)),
                      day === today ? labels.today : undefined,
                      range && day === low ? labels.rangeStart : undefined,
                      range && day === high && high !== low ? labels.rangeEnd : undefined,
                    ];
                    return (
                      <Day
                        key={day}
                        day={day}
                        label={number.format(fromDay(day).getDate())}
                        name={about.filter(Boolean).join(', ')}
                        outside={monthOf(day) !== month}
                        today={day === today}
                        selected={selected}
                        inside={inside}
                        capStart={day === low || index === 0}
                        capEnd={day === high || index === 6}
                        disabled={unavailable(day)}
                        onPress={select}
                      />
                    );
                  })}
                </View>
              ))}
            </AnimatedView>
          </LayoutAnimationConfig>
        </AnimatedView>
      </GestureDetector>

      {range && confirm ? (
        <View className="flex-row items-center gap-2 pt-2" style={{ width }}>
          <Text size="sm" tone="muted" className="min-w-0 flex-1">
            {start === null
              ? labels.selectStart
              : end === null
                ? labels.selectEnd
                : labels.dayCount(Math.abs(end - start) + 1)}
          </Text>
          <Button
            variant="ghost"
            onPress={() => {
              setDraft(null);
              onCancel?.();
            }}
          >
            {labels.cancel}
          </Button>
          <Button
            disabled={disabled || readOnly || start === null || end === null}
            onPress={() => {
              const result = { start: fromDay(start!), end: fromDay(end!) };
              setValue(result);
              emit?.(result);
              setDraft(null);
            }}
          >
            {labels.apply}
          </Button>
        </View>
      ) : null}
    </View>
  );
}
