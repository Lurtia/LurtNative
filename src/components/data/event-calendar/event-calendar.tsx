import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useMemo, useState, type ComponentRef, type Ref } from 'react';
import { I18nManager, Pressable, useWindowDimensions, View, type ViewProps } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { useAnnouncement, useLiveRegion } from '../../../lib/use-announcement';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePresenceList } from '../../../lib/use-presence-list';
import { Spinner } from '../../feedback/spinner';
import { Button, IconButton } from '../../forms/button';
import { usePressState } from '../../forms/button/use-press-state';
import {
  firstOfMonth,
  fromDay,
  monthOf,
  startOfWeek,
  toDay,
  weeksOf,
} from '../../forms/date-picker/dates';
import { arriving, leaving, slide } from '../../forms/date-picker/period-motion';
import type { Weekday } from '../../forms/date-picker/types';
import { Segment, SegmentedControl } from '../../navigation/segmented-control';
import { Heading, Text } from '../../typography/text';
import {
  endOf,
  eventsByDay,
  placeEvents,
  type CalendarEvent,
  type Placed,
} from './event-calendar-model';

export type EventCalendarView = 'month' | 'week';

/** The words of an `EventCalendar`, for translation. */
export interface EventCalendarLabels {
  month: string;
  week: string;
  view: string;
  today: string;
  previousMonth: string;
  nextMonth: string;
  previousWeek: string;
  nextWeek: string;
  allDay: string;
  noEvents: string;
  loading: string;
  events: (count: number) => string;
  more: (count: number) => string;
}

const words: EventCalendarLabels = {
  month: 'Month',
  week: 'Week',
  view: 'View',
  today: 'Today',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousWeek: 'Previous week',
  nextWeek: 'Next week',
  allDay: 'All day',
  noEvents: 'No events',
  loading: 'Loading events',
  events: (count) => (count === 1 ? '1 event' : `${count} events`),
  more: (count) => `+${count} more`,
};

export interface EventCalendarProps extends Omit<ViewProps, 'children'> {
  className?: string;
  events: readonly CalendarEvent[];
  view?: EventCalendarView;
  /** @default 'month' */
  defaultView?: EventCalendarView;
  onViewChange?: (view: EventCalendarView) => void;
  /** The selected day. The month or week shown is the one it is in. */
  date?: Date;
  /** @default today */
  defaultDate?: Date;
  onDateChange?: (date: Date) => void;
  /** An event was pressed. */
  onEventPress?: (event: CalendarEvent) => void;
  /** The first day of a week: 0 for Sunday to 6 for Saturday. @default 1 */
  weekStartsOn?: Weekday;
  /**
   * The first hour of the week view. An earlier event moves it back.
   * @default 8
   */
  startHour?: number;
  /** The hour the week view ends at. A later event moves it on. @default 18 */
  endHour?: number;
  /** A BCP 47 tag, for names and times. @default the device's */
  locale?: string;
  /** The day ringed as today. @default the current date */
  today?: Date;
  /** Shows that events are on their way. @default false */
  loading?: boolean;
  labels?: Partial<EventCalendarLabels>;
  ref?: Ref<ComponentRef<typeof View>>;
}

const colors = {
  blue: { box: 'bg-avatar-blue-bg', ink: 'text-avatar-blue-fg', dot: 'bg-avatar-blue-fg' },
  violet: { box: 'bg-avatar-violet-bg', ink: 'text-avatar-violet-fg', dot: 'bg-avatar-violet-fg' },
  pink: { box: 'bg-avatar-pink-bg', ink: 'text-avatar-pink-fg', dot: 'bg-avatar-pink-fg' },
  green: { box: 'bg-avatar-green-bg', ink: 'text-avatar-green-fg', dot: 'bg-avatar-green-fg' },
  amber: { box: 'bg-avatar-amber-bg', ink: 'text-avatar-amber-fg', dot: 'bg-avatar-amber-fg' },
  cyan: { box: 'bg-avatar-cyan-bg', ink: 'text-avatar-cyan-fg', dot: 'bg-avatar-cyan-fg' },
};
const colorOf = (event: CalendarEvent) => colors[event.color ?? 'blue'];

/** From this wide, a day of the month holds the titles of its events. */
const titlesFrom = 512;
/** From this wide, a week is a grid of hours; narrower, a list of days. */
const gridFrom = 576;
const hourHeight = 56;
const hoursWidth = 56;
/** How many events a cell of the month shows before "+2 more". */
const shownInCell = 2;
const appear = fade('quick', 'fast');

/** How the dates and times of one locale are written. */
function formats(locale: string | undefined) {
  const day = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, options);
    return (at: number) => format.format(fromDay(at));
  };
  const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
  const hour = new Intl.DateTimeFormat(locale, { hour: 'numeric' });
  const short = day({ day: 'numeric', month: 'short' });
  const long = day({ day: 'numeric', month: 'short', year: 'numeric' });
  return {
    month: day({ month: 'long', year: 'numeric' }),
    // Not `formatRange`, which Hermes does not have.
    week: (from: number) =>
      `${(fromDay(from).getFullYear() === fromDay(from + 6).getFullYear() ? short : long)(from)} – ${long(from + 6)}`,
    full: day({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    weekday: day({ weekday: 'short' }),
    date: day({ day: 'numeric' }),
    time: (date: Date) => time.format(date),
    hour: (at: number) => hour.format(new Date(2000, 0, 1, at)),
  };
}

type Formats = ReturnType<typeof formats>;

const timeOf = (event: CalendarEvent, format: Formats, labels: EventCalendarLabels) =>
  event.allDay ? labels.allDay : `${format.time(event.start)} – ${format.time(endOf(event))}`;

interface SharedProps {
  selected: number;
  today: number | null;
  byDay: Map<number, CalendarEvent[]>;
  format: Formats;
  labels: EventCalendarLabels;
  onSelect: (day: number) => void;
  onEventPress: ((event: CalendarEvent) => void) | undefined;
}

/** One event as a row: its colour, its title and when it is. */
function EventRow({
  event,
  format,
  labels,
  onEventPress,
}: Pick<SharedProps, 'format' | 'labels' | 'onEventPress'> & { event: CalendarEvent }) {
  const { pressed, hovered, handlers } = usePressState({});
  const when = timeOf(event, format, labels);
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${when}`}
      {...handlers}
      onPress={() => onEventPress?.(event)}
      className={cn(
        'min-h-11 flex-row items-center gap-3 rounded-md bg-row px-3 py-2',
        (pressed || hovered) && 'bg-row-hover',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <View aria-hidden className={cn('size-3 rounded-full', colorOf(event).dot)} />
      <View className="min-w-0 flex-1">
        <Text size="sm" weight="semibold">
          {event.title}
        </Text>
        <Text size="xs" tone="muted">
          {when}
        </Text>
      </View>
    </AnimatedPressable>
  );
}

/** The events of one day, one under another. They fold in and out as they change. */
function EventList({
  events,
  ...row
}: Pick<SharedProps, 'format' | 'labels' | 'onEventPress'> & { events: readonly CalendarEvent[] }) {
  const { entries, exited, entered } = usePresenceList(events, (event) => event.id);
  return (
    <View>
      {entries.map((entry) => (
        <Collapse
          key={entry.key}
          open={entry.present}
          appear={entry.fresh}
          onOpened={() => entered(entry.key)}
          onClosed={() => exited(entry.key)}
        >
          <View className="pb-0.5">
            <EventRow event={entry.item} {...row} />
          </View>
        </Collapse>
      ))}
      <Collapse open={events.length === 0}>
        <Text size="sm" tone="muted" className="px-2 py-3">
          {row.labels.noEvents}
        </Text>
      </Collapse>
    </View>
  );
}

/** The round date of a day: filled where it is selected, ringed where it is today. */
function DayNumber({
  day,
  selected,
  today,
  muted = false,
  format,
}: {
  day: number;
  selected: boolean;
  today: boolean;
  muted?: boolean;
  format: Formats;
}) {
  return (
    <AnimatedView
      className={cn(
        'size-8 items-center justify-center rounded-full border-2',
        selected
          ? 'border-accent bg-accent'
          : cn('bg-accent/0', today ? 'border-accent' : 'border-accent/0'),
      )}
      style={stateTransition(['backgroundColor', 'borderColor'])}
    >
      <Text
        size="sm"
        weight="semibold"
        tone={muted && !selected ? 'muted' : 'default'}
        className={selected ? 'text-on-accent' : undefined}
        maxFontSizeMultiplier={1.3}
      >
        {format.date(day)}
      </Text>
    </AnimatedView>
  );
}

function Month({
  weeks,
  month,
  wide,
  selected,
  today,
  byDay,
  format,
  labels,
  onSelect,
  onEventPress,
}: SharedProps & { weeks: number[][]; month: number; wide: boolean }) {
  return (
    <View className="gap-0.5">
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="flex-row gap-0.5"
      >
        {weeks[0]!.map((day) => (
          <Text
            key={day}
            size="xs"
            weight="semibold"
            tone="muted"
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            className="flex-1 py-1 text-center"
          >
            {format.weekday(day)}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} className="flex-row gap-0.5">
          {week.map((day) => {
            const events = byDay.get(day) ?? [];
            const chosen = day === selected;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={[
                  format.full(day),
                  day === today ? labels.today : undefined,
                  events.length ? labels.events(events.length) : labels.noEvents,
                ]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityState={{ selected: chosen }}
                aria-selected={chosen}
                onPress={() => onSelect(day)}
                className={cn(
                  'min-w-0 flex-1 gap-1 rounded-xs p-1',
                  wide ? 'min-h-26' : 'min-h-13 items-center',
                  chosen ? 'bg-row-selected' : 'bg-row active:bg-row-hover',
                )}
              >
                <View className={wide ? 'self-start' : undefined}>
                  <DayNumber
                    day={day}
                    selected={chosen}
                    today={day === today}
                    muted={monthOf(day) !== month}
                    format={format}
                  />
                </View>
                <LayoutAnimationConfig skipEntering>
                  {wide ? (
                    <View className="gap-0.5">
                      {events.slice(0, shownInCell).map((event) => (
                        <AnimatedView
                          key={event.id}
                          entering={appear.entering}
                          exiting={appear.exiting}
                          layout={layout()}
                        >
                          {/* A screen reader reads the list under the grid. */}
                          <Pressable
                            accessible={false}
                            onPress={() => {
                              onSelect(day);
                              onEventPress?.(event);
                            }}
                            className={cn('rounded-xs px-1.5 py-0.5', colorOf(event).box)}
                          >
                            <Text
                              size="xs"
                              numberOfLines={1}
                              maxFontSizeMultiplier={1.3}
                              className={colorOf(event).ink}
                            >
                              {event.title}
                            </Text>
                          </Pressable>
                        </AnimatedView>
                      ))}
                      {events.length > shownInCell ? (
                        <Text size="xs" tone="muted" numberOfLines={1} className="px-1.5">
                          {labels.more(events.length - shownInCell)}
                        </Text>
                      ) : null}
                    </View>
                  ) : (
                    // Dots where there is no room for titles. The list below has them all.
                    <View aria-hidden className="h-1.5 flex-row gap-0.5">
                      {events.slice(0, 3).map((event) => (
                        <AnimatedView
                          key={event.id}
                          entering={appear.entering}
                          exiting={appear.exiting}
                          className={cn('size-1.5 rounded-full', colorOf(event).dot)}
                        />
                      ))}
                    </View>
                  )}
                </LayoutAnimationConfig>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The date of a week view: a button that selects the day. */
function DayHeader({
  day,
  selected,
  today,
  format,
  labels,
  onSelect,
}: SharedProps & { day: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={day === today ? `${format.full(day)}, ${labels.today}` : format.full(day)}
      accessibilityState={{ selected: day === selected }}
      aria-selected={day === selected}
      onPress={() => onSelect(day)}
      className="min-h-13 items-center gap-0.5 rounded-md py-1 active:bg-row-hover"
    >
      <Text size="xs" weight="semibold" tone="muted" numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {format.weekday(day)}
      </Text>
      <DayNumber day={day} selected={day === selected} today={day === today} format={format} />
    </Pressable>
  );
}

/** A timed event in the grid of hours. */
function Block({
  placed: { event, from, to, lane, lanes },
  first,
  format,
  labels,
  onEventPress,
}: Pick<SharedProps, 'format' | 'labels' | 'onEventPress'> & { placed: Placed; first: number }) {
  const height = ((to - from) / 60) * hourHeight;
  // Under 45 minutes there is room for one line.
  const short = to - from < 45;
  const { box, ink } = colorOf(event);
  return (
    <AnimatedView
      entering={appear.entering}
      exiting={appear.exiting}
      layout={layout()}
      className="absolute p-px"
      style={{
        top: (from / 60 - first) * hourHeight,
        height,
        start: `${(lane / lanes) * 100}%`,
        width: `${100 / lanes}%`,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${event.title}, ${timeOf(event, format, labels)}`}
        hitSlop={height < 44 ? (44 - height) / 2 : 0}
        onPress={() => onEventPress?.(event)}
        className={cn(
          'flex-1 overflow-hidden rounded-xs px-1 active:opacity-70',
          short ? 'justify-center' : 'py-0.5',
          box,
        )}
      >
        <Text
          size="xs"
          weight="semibold"
          numberOfLines={short ? 1 : 2}
          maxFontSizeMultiplier={1.2}
          className={ink}
        >
          {event.title}
        </Text>
        {short ? null : (
          <Text size="xs" numberOfLines={1} maxFontSizeMultiplier={1.2} className={ink}>
            {format.time(event.start)}
          </Text>
        )}
      </Pressable>
    </AnimatedView>
  );
}

function Week({
  week,
  grid,
  startHour,
  endHour,
  ...shared
}: SharedProps & { week: number[]; grid: boolean; startHour: number; endHour: number }) {
  const { byDay, format, labels, onEventPress } = shared;

  if (!grid) {
    return (
      <View className="gap-3">
        {week.map((day) => (
          <View key={day} className="flex-row items-start gap-2">
            <View className="w-14">
              <DayHeader {...shared} day={day} />
            </View>
            <View className="min-w-0 flex-1 justify-center self-stretch">
              <EventList
                events={byDay.get(day) ?? []}
                format={format}
                labels={labels}
                onEventPress={onEventPress}
              />
            </View>
          </View>
        ))}
      </View>
    );
  }

  const placed = week.map((day) => placeEvents(byDay.get(day) ?? [], day));
  const from = Math.min(startHour, ...placed.flat().map((item) => Math.floor(item.from / 60)));
  const to = Math.max(endHour, ...placed.flat().map((item) => Math.ceil(item.to / 60)));
  const hours = Array.from({ length: Math.max(0, to - from) }, (_, index) => from + index);
  const allDay = week.map((day) => (byDay.get(day) ?? []).filter((event) => event.allDay));

  return (
    <View className="gap-1">
      <View className="flex-row gap-0.5">
        <View style={{ width: hoursWidth }} />
        {week.map((day) => (
          <View key={day} className="min-w-0 flex-1">
            <DayHeader {...shared} day={day} />
          </View>
        ))}
      </View>
      <Collapse open={allDay.some((events) => events.length > 0)}>
        <View className="flex-row gap-0.5">
          <View className="justify-center" style={{ width: hoursWidth }}>
            <Text size="xs" tone="muted" maxFontSizeMultiplier={1.2}>
              {labels.allDay}
            </Text>
          </View>
          {week.map((day, at) => (
            <View key={day} className="min-w-0 flex-1 gap-0.5">
              <LayoutAnimationConfig skipEntering>
                {allDay[at]!.map((event) => (
                  <AnimatedView
                    key={event.id}
                    entering={appear.entering}
                    exiting={appear.exiting}
                    layout={layout()}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`${event.title}, ${format.full(day)}, ${labels.allDay}`}
                      hitSlop={{ top: 8, bottom: 8 }}
                      onPress={() => onEventPress?.(event)}
                      className={cn(
                        'min-h-7 justify-center rounded-xs px-1 active:opacity-70',
                        colorOf(event).box,
                      )}
                    >
                      <Text
                        size="xs"
                        numberOfLines={1}
                        maxFontSizeMultiplier={1.2}
                        className={colorOf(event).ink}
                      >
                        {event.title}
                      </Text>
                    </Pressable>
                  </AnimatedView>
                ))}
              </LayoutAnimationConfig>
            </View>
          ))}
        </View>
      </Collapse>
      <View className="flex-row gap-0.5">
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: hoursWidth }}
        >
          {hours.map((hour) => (
            <View key={hour} style={{ height: hourHeight }}>
              <Text size="xs" tone="muted" numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {format.hour(hour)}
              </Text>
            </View>
          ))}
        </View>
        {week.map((day, at) => (
          <View key={day} className="min-w-0 flex-1 rounded-xs bg-row">
            {hours.map((hour, index) => (
              <View
                key={hour}
                className={index ? 'border-t border-table-line' : undefined}
                style={{ height: hourHeight }}
              />
            ))}
            <LayoutAnimationConfig skipEntering>
              {placed[at]!.map((item) => (
                <Block
                  key={item.event.id}
                  placed={item}
                  first={from}
                  format={format}
                  labels={labels}
                  onEventPress={onEventPress}
                />
              ))}
            </LayoutAnimationConfig>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * A month or a week of events. The month lists the events of the selected day
 * under its grid. Where it is narrow, as on a phone, a day of the month shows
 * dots and the week is a list of its days. A swipe across goes to the next or
 * the previous one.
 */
export function EventCalendar({
  events,
  view: viewProp,
  defaultView = 'month',
  onViewChange,
  date: dateProp,
  defaultDate,
  onDateChange,
  onEventPress,
  weekStartsOn = 1,
  startHour = 8,
  endHour = 18,
  locale,
  today: todayProp,
  loading = false,
  labels: ownLabels,
  className,
  ...props
}: EventCalendarProps) {
  const labels = { ...words, ...ownLabels };
  const format = useMemo(() => formats(locale), [locale]);
  const reduced = useReducedMotion();
  const today = toDay(todayProp) ?? toDay(new Date())!;
  const [view, setView] = useControllableState<EventCalendarView>(
    viewProp,
    defaultView,
    onViewChange,
  );
  const [own, setOwn] = useState(() => toDay(defaultDate) ?? today);
  const selected = toDay(dateProp) ?? own;
  const window = useWindowDimensions();
  const [measured, setMeasured] = useState<number>();
  const width = measured ?? window.width - 56;

  const select = (day: number) => {
    if (day === selected) return;
    setOwn(day);
    onDateChange?.(fromDay(day));
  };
  const step = (by: number) => {
    if (view === 'week') return select(selected + by * 7);
    // The same day of the month, or its last where it is shorter.
    const next = monthOf(selected) + by;
    const date = selected - firstOfMonth(monthOf(selected));
    select(Math.min(firstOfMonth(next) + date, firstOfMonth(next + 1) - 1));
  };

  const month = monthOf(selected);
  const weeks =
    view === 'month'
      ? weeksOf(month, weekStartsOn)
      : [Array.from({ length: 7 }, (_, at) => startOfWeek(selected, weekStartsOn) + at)];
  const first = weeks[0]![0]!;
  const byDay = eventsByDay(events, first, weeks[weeks.length - 1]![6]!);
  const title = view === 'month' ? format.month(firstOfMonth(month)) : format.week(first);
  const period = `${view}-${first}`;

  // Which way the new month or week comes in from. A change of view only fades.
  const [seen, setSeen] = useState({ period, view, first, direction: 0 });
  if (seen.period !== period) {
    setSeen({
      period,
      view,
      first,
      direction: seen.view === view ? Math.sign(first - seen.first) : 0,
    });
  }

  useLiveRegion(title, false);
  useAnnouncement(loading, labels.loading);

  const swipe = Gesture.Pan()
    .withTestId('event-calendar-swipe')
    .runOnJS(true)
    // Across it turns the page; a tap picks, and up and down scrolls.
    .activeOffsetX([-16, 16])
    .failOffsetY([-12, 12])
    .onEnd((event, success) => {
      if (!success || Math.abs(event.translationX) < 40) return;
      step(event.translationX < 0 !== I18nManager.isRTL ? 1 : -1);
    });

  const shared: SharedProps = {
    selected,
    today,
    byDay,
    format,
    labels,
    onSelect: select,
    onEventPress,
  };
  const previous = view === 'month' ? labels.previousMonth : labels.previousWeek;
  const next = view === 'month' ? labels.nextMonth : labels.nextWeek;

  return (
    <View
      aria-busy={loading}
      {...props}
      className={cn(
        'w-full min-w-0 gap-3 rounded-xl bg-surface-raised p-surface shadow-soft-4',
        className,
      )}
    >
      <View
        className="gap-3"
        onLayout={(event) => {
          const next = event.nativeEvent.layout.width;
          if (next) setMeasured(next);
        }}
      >
        <View className="flex-row flex-wrap items-center gap-2 ps-2 pt-1">
          <View className="min-w-40 flex-1 flex-row items-center gap-2">
            <AnimatedView key={title} entering={appear.entering} className="shrink">
              <Heading level="h4" accessibilityLiveRegion="polite">
                {title}
              </Heading>
            </AnimatedView>
            {loading ? (
              <AnimatedView entering={appear.entering} exiting={appear.exiting}>
                <Spinner label={null} />
              </AnimatedView>
            ) : null}
          </View>
          <View className="flex-row items-center gap-1">
            <IconButton variant="ghost" size="md" aria-label={previous} onPress={() => step(-1)}>
              {I18nManager.isRTL ? <ChevronRight /> : <ChevronLeft />}
            </IconButton>
            <Button variant="secondary" size="sm" onPress={() => select(today)}>
              {labels.today}
            </Button>
            <IconButton variant="ghost" size="md" aria-label={next} onPress={() => step(1)}>
              {I18nManager.isRTL ? <ChevronLeft /> : <ChevronRight />}
            </IconButton>
          </View>
          <SegmentedControl
            size="sm"
            aria-label={labels.view}
            value={view}
            onValueChange={(value) => setView(value as EventCalendarView)}
          >
            <Segment value="month">{labels.month}</Segment>
            <Segment value="week">{labels.week}</Segment>
          </SegmentedControl>
        </View>
        <GestureDetector gesture={swipe}>
          <View collapsable={false}>
            {/* As high as what it shows, and it eases from one to the next. */}
            <AutoHeight>
              <LayoutAnimationConfig skipEntering>
                <AnimatedView
                  key={period}
                  entering={seen.direction === 0 || reduced ? arriving : slide(seen.direction)}
                  exiting={leaving}
                >
                  {view === 'month' ? (
                    <Month {...shared} weeks={weeks} month={month} wide={width >= titlesFrom} />
                  ) : (
                    <Week
                      {...shared}
                      week={weeks[0]!}
                      grid={width >= gridFrom}
                      startHour={startHour}
                      endHour={endHour}
                    />
                  )}
                </AnimatedView>
              </LayoutAnimationConfig>
            </AutoHeight>
          </View>
        </GestureDetector>
        <Collapse open={view === 'month'} gap={12}>
          <View className="gap-2">
            <Text
              size="sm"
              weight="semibold"
              tone="muted"
              accessibilityRole="header"
              className="px-2"
            >
              {format.full(selected)}
            </Text>
            {/* Another day is another list: it fades in whole. */}
            <AutoHeight>
              <LayoutAnimationConfig skipEntering>
                <AnimatedView key={selected} entering={arriving} exiting={leaving}>
                  <EventList
                    events={byDay.get(selected) ?? []}
                    format={format}
                    labels={labels}
                    onEventPress={onEventPress}
                  />
                </AnimatedView>
              </LayoutAnimationConfig>
            </AutoHeight>
          </View>
        </Collapse>
      </View>
    </View>
  );
}
