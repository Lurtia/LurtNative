import { useState } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, stateTransition } from '../../../lib/motion';
import { Text } from '../../typography/text';
import { AXIS_HEIGHT, BottomLabels, ValueAxis } from './axes';
import { ChartFrame } from './frame';
import { along, axis, formatNumber, gutterFor, isValue, uniqueKeys } from './scale';
import { useSeriesColors } from './series-colors';
import { TooltipRows, TooltipValue, type TooltipPoint } from './tooltip';
import type { ChartBaseProps, ChartDatum, ChartSeries } from './types';
import { useChartCursor } from './use-chart-cursor';
import { useGlide } from './use-glide';

export interface BarChartProps extends ChartBaseProps {
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  /** Columns that stand, or bars that lie with their names beside them. @default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** The series of a category pile up instead of standing side by side. @default false */
  stacked?: boolean;
  /** The room for the names of horizontal bars. @default 96 */
  categoryWidth?: number;
  /**
   * A category was tapped. `series` is the one of the bar, or of the segment of
   * a stack; with one series it is always that one. With several it is
   * `undefined` for a tap beside the bars. A screen reader has an action for
   * the category and one for each of its series.
   */
  onSelect?: (datum: ChartDatum, index: number, series: ChartSeries | undefined) => void;
}

/** The room above the plot, and the room after horizontal bars. */
const top = 8;
const end = 16;

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const appear = fade('quick', 'base');

/** One bar, which grows from the baseline and moves to each new value. */
function Bar({
  rect,
  from,
  color,
  dimmed,
  corners,
}: {
  rect: Rect;
  /** Flat on the baseline. */
  from: Rect;
  color: string;
  dimmed: boolean;
  corners: string;
}) {
  const x = useGlide(rect.x, from.x);
  const y = useGlide(rect.y, from.y);
  const width = useGlide(rect.width, from.width);
  const height = useGlide(rect.height, from.height);
  const place = useAnimatedStyle(() => ({
    left: x.value,
    top: y.value,
    width: width.value,
    height: height.value,
  }));
  return (
    <AnimatedView entering={appear.entering} exiting={appear.exiting} className="absolute inset-0">
      <AnimatedView testID="chart-bar" className="absolute" style={place}>
        <AnimatedView
          className={cn('absolute inset-0', corners)}
          style={[
            { backgroundColor: color, opacity: dimmed ? 0.4 : 1 },
            stateTransition(['opacity', 'backgroundColor']),
          ]}
        />
      </AnimatedView>
    </AnimatedView>
  );
}

/** The name of a horizontal bar. */
function Category({
  at,
  height,
  width,
  label,
}: {
  at: number;
  height: number;
  width: number;
  label: string;
}) {
  const y = useGlide(at);
  const place = useAnimatedStyle(() => ({ top: y.value }));
  return (
    <AnimatedView
      entering={appear.entering}
      exiting={appear.exiting}
      className="absolute left-0 justify-center pr-3"
      style={[{ height, width }, place]}
    >
      <Text size="xs" tone="muted" numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </AnimatedView>
  );
}

/**
 * Compares values across categories, as columns or as bars. Tap it or drag
 * across it to read a category; a screen reader steps through them. Name it with
 * `aria-label`.
 */
export function BarChart({
  data,
  series,
  orientation = 'vertical',
  stacked = false,
  categoryWidth = 96,
  height: heightProp,
  formatValue = formatNumber,
  formatTick = formatValue,
  emptyMessage = 'No data',
  legendLabel = 'Legend',
  activeIndex,
  defaultActiveIndex,
  onActiveIndexChange,
  onSelect,
  ...props
}: BarChartProps) {
  const horizontal = orientation === 'horizontal';
  const painted = useSeriesColors(series);
  const [width, setWidth] = useState(0);
  const count = data.length;
  const single = painted.length === 1;
  // How many bars stand side by side in a category.
  const beside = stacked ? 1 : Math.max(1, painted.length);

  // Where each value starts and ends on the value axis: a stack builds up from
  // zero, upwards and downwards apart.
  const spans = data.map((datum) => {
    let above = 0;
    let below = 0;
    return painted.map((each) => {
      const value = datum.values[each.key];
      if (!isValue(value)) return null;
      if (!stacked) return { value, from: Math.min(0, value), to: Math.max(0, value) };
      if (value < 0) {
        below += value;
        return { value, from: below, to: below - value };
      }
      above += value;
      return { value, from: above - value, to: above };
    });
  });
  const ends = spans.flatMap((each) => each.flatMap((span) => (span ? [span.from, span.to] : [])));
  const empty = ends.length === 0;
  const scale = axis(ends);
  const zero = along(0, scale);

  const thickness = beside > 1 ? 12 : 20;
  const rowHeight =
    horizontal && heightProp !== undefined
      ? (heightProp - AXIS_HEIGHT) / Math.max(1, count)
      : Math.max(36, beside * (thickness + 2) + 14);
  const height = heightProp ?? (horizontal && count ? count * rowHeight + AXIS_HEIGHT : 240);
  const gutter = horizontal ? categoryWidth : gutterFor(scale, formatTick);
  // The room the bars have, along the categories for columns.
  const span = Math.max(0, width - gutter - (horizontal ? end : 0));
  const plotHeight = height - AXIS_HEIGHT - (horizontal ? 0 : top);

  const keys = uniqueKeys(data.map((datum) => datum.key ?? datum.label));
  const titleOf = (datum: ChartDatum) => datum.title ?? datum.label;
  const read = (index: number) =>
    painted.map((each, at) => {
      const value = spans[index]?.[at];
      return { ...each, text: value ? formatValue(value.value) : '–' };
    });

  const bars = data.flatMap((_, index) =>
    painted.flatMap((one, at) => {
      const value = spans[index]![at];
      if (!value) return [];
      const down = value.value < 0;
      const slot = stacked ? 0 : at;
      // Only the far end of a bar, or of a stack, is round.
      const last =
        !stacked ||
        !spans[index]!.some((other, later) => later > at && other && other.value < 0 === down);
      // A stack's pieces keep 2px between them.
      const inner = stacked && (down ? value.to !== 0 : value.from !== 0);
      const low = along(value.from, scale);
      const high = along(value.to, scale);
      const wide = Math.min(beside > 1 ? 24 : 32, (0.7 * span) / Math.max(1, count * beside));
      const offset = slot - beside / 2;
      const gap = inner ? 2 : 0;
      const rect: Rect = horizontal
        ? {
            x: gutter + low * span + (down ? 0 : gap),
            y:
              index * rowHeight +
              (rowHeight - beside * thickness - (beside - 1) * 2) / 2 +
              slot * (thickness + 2),
            width: Math.max(0, (high - low) * span - gap),
            height: thickness,
          }
        : {
            x: gutter + ((index + 0.5) / count) * span + offset * wide + (offset + 0.5) * 2,
            y: top + (1 - high) * plotHeight + (down ? gap : 0),
            width: wide,
            height: Math.max(0, (high - low) * plotHeight - gap),
          };
      const from: Rect = horizontal
        ? { ...rect, x: gutter + zero * span, width: 0 }
        : { ...rect, y: top + (1 - zero) * plotHeight, height: 0 };
      const corners = !last
        ? ''
        : horizontal
          ? down
            ? 'rounded-l-md'
            : 'rounded-r-md'
          : down
            ? 'rounded-b-md'
            : 'rounded-t-md';
      return [{ key: `${keys[index]}|${one.key}`, series: one, index, rect, from, corners }];
    }),
  );

  // Which of several series is meant, as the finger says.
  const selectable = Boolean(onSelect) && painted.length > 1;
  const [segment, setSegment] = useState<string | null>(null);
  const cursor = useChartCursor({
    count: empty ? 0 : count,
    start: 0,
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
  });

  const locate = (x: number, y: number) =>
    horizontal ? Math.floor(y / rowHeight) : Math.floor(((x - gutter) / span) * count);
  const segmentAt = (x: number, y: number) =>
    bars.find(
      ({ rect }) =>
        x >= rect.x - 1 &&
        x <= rect.x + rect.width + 1 &&
        y >= rect.y - 1 &&
        y <= rect.y + rect.height + 1,
    )?.series.key ?? null;

  const choose = (index: number, key: string | null) => {
    const datum = data[index];
    if (!datum) return;
    const picked = single ? series[0] : series.find((each) => each.key === key);
    onSelect?.(datum, index, picked);
  };

  // The series picked in the category that shows, if it has a bar there.
  const marked =
    selectable && bars.some((bar) => bar.index === cursor.current && bar.series.key === segment)
      ? segment
      : null;
  const datum = data[cursor.current];
  const valueText = datum
    ? `${titleOf(datum)}: ${read(cursor.current)
        .map((each) => (single ? each.text : `${each.label} ${each.text}`))
        .join(', ')}`
    : '';

  let tooltip: TooltipPoint | null = null;
  const picked = cursor.active === null ? undefined : data[cursor.active];
  if (picked && !empty) {
    const index = cursor.active!;
    const rows = read(index);
    const reach = Math.max(0, ...spans[index]!.map((each) => each?.to ?? 0));
    const at = along(reach, scale);
    tooltip = {
      id: `${keys[index]}|${titleOf(picked)}|${marked}|${rows.map((row) => `${row.label}${row.text}`)}`,
      // Over a tall stack it would hide the segments there are to pick from.
      placement: selectable && stacked && !horizontal ? 'side' : 'above',
      inverse: single,
      x: horizontal ? gutter + at * span : gutter + ((index + 0.5) / count) * span,
      y: horizontal ? index * rowHeight + 4 : top + (1 - at) * plotHeight,
      content: single ? (
        <TooltipValue title={titleOf(picked)} value={rows[0]!.text} />
      ) : (
        <TooltipRows
          title={titleOf(picked)}
          rows={rows.map((row) => ({
            key: row.key,
            name: row.label,
            value: row.text,
            color: row.color,
            picked: row.key === marked,
          }))}
        />
      ),
    };
  }

  const drawn = empty ? [] : bars;
  return (
    <ChartFrame
      {...props}
      height={height}
      width={width}
      onWidth={setWidth}
      empty={empty}
      emptyLabel={emptyMessage}
      legendLabel={legendLabel}
      legend={painted.map((each) => ({ ...each, shape: 'dot' }))}
      cursor={cursor}
      valueText={valueText}
      tooltip={tooltip}
      vertical={horizontal}
      onPoint={(x, y) => {
        cursor.pick(locate(x, y));
        setSegment(segmentAt(x, y));
      }}
      onTap={(x, y) => {
        const index = Math.max(0, Math.min(count - 1, locate(x, y)));
        const key = segmentAt(x, y);
        setSegment(key);
        // A second tap puts it away, unless a tap picks the category.
        cursor.pick(!onSelect && index === cursor.active ? null : index);
        choose(index, key);
      }}
      onActivate={onSelect && (() => choose(cursor.current, null))}
      actions={
        selectable
          ? bars
              .filter((bar) => bar.index === cursor.current)
              .map((bar) => ({
                name: `select:${bar.series.key}`,
                label: `Select ${bar.series.label}`,
                run: () => choose(cursor.current, bar.series.key),
              }))
          : []
      }
    >
      {/* Turned the other way, the old drawing fades out under the new one. */}
      <AnimatedView
        key={orientation}
        entering={appear.entering}
        exiting={appear.exiting}
        className="absolute inset-0"
      >
        {horizontal ? (
          <>
            <View className="absolute inset-y-0" style={{ left: gutter, width: span }}>
              <ValueAxis
                vertical
                scale={empty ? null : scale}
                format={formatTick}
                gutter={0}
                width={span}
                height={height}
              />
            </View>
            {(empty ? [] : data).map((each, index) => (
              <Category
                key={keys[index]}
                label={each.label}
                at={index * rowHeight}
                height={rowHeight}
                width={gutter}
              />
            ))}
          </>
        ) : (
          <>
            <View className="absolute inset-x-0" style={{ top, height: plotHeight }}>
              <ValueAxis
                scale={empty ? null : scale}
                format={formatTick}
                gutter={gutter}
                width={width}
                height={plotHeight}
              />
            </View>
            <View className="absolute bottom-0 h-4" style={{ left: gutter, width: span }}>
              <BottomLabels
                width={span}
                labels={(empty ? [] : data).map((each, index) => ({
                  key: keys[index]!,
                  label: each.label,
                  at: (index + 0.5) / count,
                }))}
              />
            </View>
          </>
        )}
        {drawn.map((bar) => (
          <Bar
            key={bar.key}
            rect={bar.rect}
            from={bar.from}
            color={bar.series.color}
            corners={bar.corners}
            // The other bars of its category step back from the picked one.
            dimmed={marked !== null && bar.index === cursor.active && bar.series.key !== marked}
          />
        ))}
      </AnimatedView>
    </ChartFrame>
  );
}
