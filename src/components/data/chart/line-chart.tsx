import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AnimatedView } from '../../../lib/animated';
import { fade, movement } from '../../../lib/motion';
import { AXIS_HEIGHT, BottomLabels, References, ValueAxis } from './axes';
import { ChartFrame } from './frame';
import { between, pair, path, type PathPoint } from './path';
import { along, axis, formatNumber, gutterFor, isValue, uniqueKeys } from './scale';
import { useSeriesColors, type PaintedSeries } from './series-colors';
import { TooltipRows, TooltipValue, type TooltipPoint } from './tooltip';
import type { ChartBaseProps, ChartDatum, ChartReference, ChartSeries } from './types';
import { useChartCursor } from './use-chart-cursor';
import { useGlide } from './use-glide';

export interface LineChartSeries extends ChartSeries {
  /** A plan or a pace rather than what happened. @default false */
  dashed?: boolean;
  /** Fills the room under the line. @default false */
  area?: boolean;
}

export interface LineChartProps extends ChartBaseProps {
  /** The points along the x axis, evenly spaced, in order. */
  data: readonly ChartDatum[];
  /**
   * A line each. A line stops where its values are `null`: that is how progress
   * ends at today while the axis runs on.
   */
  series: readonly LineChartSeries[];
  references?: readonly ChartReference[];
  /** The value axis starts at zero. Filled areas need it. @default true */
  zero?: boolean;
  /** A point was tapped, or activated by a screen reader. */
  onSelect?: (datum: ChartDatum, index: number) => void;
}

const top = 8;
/** Room for half a dot and half a label at both ends. */
const inset = 12;
/** What the drawing needs around the plot, so a stroke at an edge is whole. */
const bleed = 8;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const appear = fade('base', 'fast');

/** A line, and its area, which move from one shape to the next. */
function Line({
  series,
  points,
  baseline,
}: {
  series: LineChartSeries & PaintedSeries;
  points: PathPoint[];
  baseline: number;
}) {
  // It rises from the baseline at first.
  const flat = () => points.map((point) => ({ ...point, y: baseline }));
  const from = useSharedValue<PathPoint[]>(flat());
  const to = useSharedValue<PathPoint[]>(points);
  const progress = useSharedValue(0);
  const drawn = useRef<PathPoint[] | null>(null);
  const shape = points.map((point) => `${point.key} ${point.x} ${point.y} ${point.move}`).join();

  useEffect(() => {
    const now = drawn.current
      ? between(from.value, to.value, progress.value)
      : points.map((point) => ({ ...point, y: baseline }));
    const pairs = pair(now, points, baseline);
    from.value = pairs.map((each) => each.from);
    to.value = pairs.map((each) => each.to);
    drawn.current = points;
    progress.value = 0;
    progress.value = withTiming(1, movement('base'));
    // Only when the shape changes, not with each new array of it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape]);

  const line = useAnimatedProps(() => ({
    d: path(between(from.value, to.value, progress.value)) || 'M 0 0',
  }));
  const area = useAnimatedProps(() => ({
    d: path(between(from.value, to.value, progress.value), baseline) || 'M 0 0',
  }));

  return (
    <>
      {series.area ? (
        <AnimatedPath
          testID={`chart-area-${series.key}`}
          animatedProps={area}
          fill={series.color}
          fillOpacity={0.1}
        />
      ) : null}
      <AnimatedPath
        testID={`chart-line-${series.key}`}
        animatedProps={line}
        stroke={series.color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={series.dashed ? '6 6' : undefined}
        fill="none"
      />
    </>
  );
}

/** A dot at a place in the plot. */
function Dot({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  const left = useGlide(x - size / 2);
  const middle = useGlide(y - size / 2);
  const place = useAnimatedStyle(() => ({ left: left.value, top: middle.value }));
  return (
    <AnimatedView
      entering={appear.entering}
      exiting={appear.exiting}
      className="absolute rounded-full border-2 border-surface-raised"
      style={[{ width: size, height: size, backgroundColor: color }, place]}
    />
  );
}

/** The line down the plot through the picked point. */
function Crosshair({ x }: { x: number }) {
  const left = useGlide(x - 0.5);
  const place = useAnimatedStyle(() => ({ left: left.value }));
  return (
    <AnimatedView
      testID="chart-crosshair"
      entering={appear.entering}
      exiting={appear.exiting}
      className="absolute inset-y-0 w-px bg-line-input"
      style={place}
    />
  );
}

/**
 * Values over time or along steps, such as progress towards a goal. Tap it or
 * drag across it to read a point; a screen reader steps through them. Name it
 * with `aria-label`.
 */
export function LineChart({
  data,
  series,
  references = [],
  zero = true,
  height = 240,
  formatValue = formatNumber,
  formatTick = formatValue,
  emptyMessage = 'No data',
  legendLabel = 'Legend',
  activeIndex,
  defaultActiveIndex,
  onActiveIndexChange,
  onSelect,
  ...props
}: LineChartProps) {
  const painted = useSeriesColors(series);
  const [width, setWidth] = useState(0);
  const count = data.length;
  const single = painted.length === 1;

  const values = data.flatMap((datum) => series.map((each) => datum.values[each.key]));
  const finite = values.filter(isValue);
  const empty = finite.length === 0;
  const scale = axis(empty ? [] : [...finite, ...references.map((each) => each.value)], { zero });
  const gutter = gutterFor(scale, formatTick);
  const start = gutter + inset;
  const span = Math.max(0, width - start - inset);
  const plotHeight = height - AXIS_HEIGHT - top;
  const across = (index: number) => (count === 1 ? 0.5 : index / (count - 1));
  const down = (value: number) => (1 - along(value, scale)) * plotHeight;
  const baseline = down(Math.max(scale.min, Math.min(scale.max, 0))) + bleed;

  const keys = uniqueKeys(data.map((datum) => datum.key ?? datum.label));
  const titleOf = (datum: ChartDatum) => datum.title ?? datum.label;
  const read = (index: number) =>
    painted.map((each) => {
      const value = data[index]?.values[each.key];
      return { ...each, value, text: isValue(value) ? formatValue(value) : '–' };
    });

  // Progress is read where it got to: a plan that runs on does not count.
  const happened = series.filter((each) => !each.dashed);
  let latest = count - 1;
  while (
    latest > 0 &&
    !(happened.length ? happened : series).some((each) => isValue(data[latest]!.values[each.key]))
  )
    latest -= 1;

  const cursor = useChartCursor({
    count: empty ? 0 : count,
    start: latest,
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
  });
  const locate = (x: number) => Math.round(((x - start) / span) * (count - 1)) || 0;

  const datum = data[cursor.current];
  const valueText = datum
    ? `${titleOf(datum)}: ${read(cursor.current)
        .map((each) => (single ? each.text : `${each.label} ${each.text}`))
        .join(', ')}`
    : '';

  const picked = cursor.active === null ? undefined : data[cursor.active];
  let tooltip: TooltipPoint | null = null;
  if (picked && !empty) {
    const rows = read(cursor.active!);
    tooltip = {
      id: `${keys[cursor.active!]}|${titleOf(picked)}|${rows.map((row) => `${row.label}${row.text}`)}`,
      placement: 'side',
      inverse: single,
      x: start + across(cursor.active!) * span,
      y: top,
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
          }))}
        />
      ),
    };
  }

  const lines = painted.map((each) => {
    const points: PathPoint[] = [];
    let gap = true;
    data.forEach((datum, index) => {
      const value = datum.values[each.key];
      if (!isValue(value)) {
        gap = true;
        return;
      }
      const x = across(index) * span + bleed;
      points.push({ key: keys[index]!, x, y: down(value) + bleed, move: gap });
      gap = false;
    });
    return { series: each, points };
  });
  // A value with a gap on both sides has no line to be seen on.
  const alone = lines.flatMap(({ series, points }) =>
    points
      .filter((point, index) => point.move && (points[index + 1]?.move ?? true))
      .map((point) => ({ series, point })),
  );

  const at = across(cursor.current) * span;

  return (
    <ChartFrame
      {...props}
      height={height}
      width={width}
      onWidth={setWidth}
      empty={empty}
      emptyLabel={emptyMessage}
      legendLabel={legendLabel}
      legend={painted.map((each) => ({ ...each, shape: each.dashed ? 'dashed' : 'line' }))}
      cursor={cursor}
      valueText={valueText}
      note={references.map((each) => `${each.label}: ${formatValue(each.value)}`).join(', ')}
      tooltip={tooltip}
      onPoint={(x) => cursor.pick(locate(x))}
      onTap={(x) => {
        const index = Math.max(0, Math.min(count - 1, locate(x)));
        cursor.pick(!onSelect && index === cursor.active ? null : index);
        onSelect?.(data[index]!, index);
      }}
      onActivate={onSelect && (() => onSelect(data[cursor.current]!, cursor.current))}
    >
      <View className="absolute inset-x-0" style={{ top, height: plotHeight }}>
        <ValueAxis
          scale={empty ? null : scale}
          format={formatTick}
          gutter={gutter}
          width={width}
          height={plotHeight}
        />
      </View>
      <View className="absolute" style={{ left: start, width: span, top, height: plotHeight }}>
        <References
          references={empty ? [] : references}
          scale={scale}
          width={span}
          height={plotHeight}
        />
        {!empty && span > 0 ? (
          <AnimatedView
            entering={appear.entering}
            exiting={appear.exiting}
            className="absolute"
            style={{ left: -bleed, top: -bleed }}
          >
            <Svg width={span + bleed * 2} height={plotHeight + bleed * 2}>
              {lines.map((line) => (
                <Line
                  key={line.series.key}
                  series={line.series}
                  points={line.points}
                  baseline={baseline}
                />
              ))}
            </Svg>
          </AnimatedView>
        ) : null}
        {(empty ? [] : alone).map(({ series, point }) => (
          <Dot
            key={`${series.key}|${point.key}`}
            x={point.x - bleed}
            y={point.y - bleed}
            size={8}
            color={series.color}
          />
        ))}
        {tooltip ? <Crosshair x={at} /> : null}
        {(tooltip ? read(cursor.current) : []).flatMap((each) =>
          isValue(each.value) ? (
            <Dot key={each.key} x={at} y={down(each.value)} size={14} color={each.color} />
          ) : (
            []
          ),
        )}
      </View>
      <View className="absolute bottom-0 h-4" style={{ left: start, width: span }}>
        <BottomLabels
          width={span}
          labels={(empty ? [] : data).map((each, index) => ({
            key: keys[index]!,
            label: each.label,
            at: across(index),
          }))}
        />
      </View>
    </ChartFrame>
  );
}
