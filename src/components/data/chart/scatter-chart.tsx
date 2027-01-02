import { useState } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { moveTransition, usePresenceMotion } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { AXIS_HEIGHT, BottomLabels, References, ValueAxis } from './axes';
import { ChartFrame } from './frame';
import { along, axis, formatNumber, gutterFor, isValue, uniqueKeys } from './scale';
import { useSeriesColors } from './series-colors';
import { TooltipRows, type TooltipPoint } from './tooltip';
import type { ChartBaseProps, ChartReference, ChartSeries } from './types';
import { useChartCursor } from './use-chart-cursor';
import { useGlide } from './use-glide';

export interface ScatterPoint {
  /** Follows the point when the data changes. */
  key: string;
  x: number;
  y: number;
  /** Names the point in the tooltip and to a screen reader. */
  label: string;
  /** The `key` of its series, when there are series. */
  series?: string;
}

export interface ScatterChartProps extends ChartBaseProps {
  /**
   * A dot each. `activeIndex` counts in this array; a screen reader walks the
   * dots from left to right.
   */
  points: readonly ScatterPoint[];
  /** The kinds of point, each in a colour of its own. */
  series?: readonly ChartSeries[];
  /** Horizontal lines, such as a median and a percentile of y. */
  references?: readonly ChartReference[];
  /** What x is, in the tooltip and to a screen reader. @default 'X' */
  xLabel?: string;
  /** What y is. @default 'Y' */
  yLabel?: string;
  /** Writes an x value, such as a date from a timestamp. */
  formatX?: (value: number) => string;
  /** The x values to name under the plot, instead of round ones. */
  xTicks?: readonly number[];
  /** The value axis starts at zero. @default true */
  zero?: boolean;
  /** A dot was tapped, or activated by a screen reader. */
  onSelect?: (point: ScatterPoint, index: number) => void;
}

const top = 8;
const inset = 12;

function Dot({ x, y, color, active }: { x: number; y: number; color: string; active: boolean }) {
  const left = useGlide(x - 6);
  const middle = useGlide(y - 6);
  const ring = useColor('text');
  const reduced = useReducedMotion();
  const motion = usePresenceMotion({ scale: 0.4, enter: 'base', exit: 'fast' });
  const place = useAnimatedStyle(() => ({ left: left.value, top: middle.value }));
  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      className="absolute size-3"
      style={[place, { zIndex: active ? 1 : 0 }]}
    >
      <AnimatedView
        testID="chart-point"
        className="size-3 rounded-full border-2 border-surface-raised"
        style={[
          {
            backgroundColor: color,
            outlineWidth: 2,
            outlineColor: active ? ring : 'transparent',
            transform: [{ scale: active ? 1.35 : 1 }],
          },
          moveTransition(['transform', 'outlineColor'], 'quick', reduced),
        ]}
      />
    </AnimatedView>
  );
}

/**
 * How two measures of many things relate. Tap a dot or drag across the plot to
 * read the dots; a screen reader steps through them one by one. Name it with
 * `aria-label`.
 */
export function ScatterChart({
  points,
  series,
  references = [],
  xLabel = 'X',
  yLabel = 'Y',
  formatX = formatNumber,
  xTicks,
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
}: ScatterChartProps) {
  const painted = useSeriesColors(series ?? [{ key: '', label: yLabel }]);
  const [width, setWidth] = useState(0);
  const many = painted.length > 1;

  // By place in `points`, those that can be drawn, from left to right.
  const order = points
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => isValue(point.x) && isValue(point.y))
    .sort((a, b) => a.point.x - b.point.x || a.point.y - b.point.y)
    .map(({ index }) => index);
  const drawn = order.map((index) => points[index]!);
  const empty = drawn.length === 0;

  const xs = [...drawn.map((point) => point.x), ...(xTicks ?? [])];
  const xRound = axis(xs, { zero: false });
  // Given ticks span the axis as they are.
  const xScale = xTicks?.length
    ? { min: Math.min(...xs), max: Math.max(...xs), ticks: [...new Set(xTicks)] }
    : xRound;
  const scale = axis(
    empty ? [] : [...drawn, ...references].map((each) => ('y' in each ? each.y : each.value)),
    { zero },
  );
  const gutter = gutterFor(scale, formatTick);
  const start = gutter + inset;
  const span = Math.max(0, width - start - inset);
  const plotHeight = height - AXIS_HEIGHT - top;
  const across = (value: number) => (xScale.max === xScale.min ? 0.5 : along(value, xScale));
  const down = (value: number) => (1 - along(value, scale)) * plotHeight;
  const keys = uniqueKeys(drawn.map((point) => point.key));

  const seriesOf = (point: ScatterPoint) =>
    painted.find((each) => each.key === point.series) ?? painted[0]!;

  // The cursor counts from left to right, the props in `points`. A point that
  // cannot be drawn is none.
  const toPlace = (index: number | null | undefined) => {
    if (index === null || index === undefined) return index;
    const place = order.indexOf(index);
    return place === -1 ? null : place;
  };
  const cursor = useChartCursor({
    count: drawn.length,
    start: 0,
    activeIndex: toPlace(activeIndex),
    defaultActiveIndex: toPlace(defaultActiveIndex),
    onActiveIndexChange:
      onActiveIndexChange &&
      ((place) => onActiveIndexChange(place === null ? null : order[place]!)),
  });

  const nearest = (x: number, y: number) => {
    let found = 0;
    let best = Infinity;
    drawn.forEach((point, place) => {
      // Across counts as much as up.
      const distance = Math.hypot(start + across(point.x) * span - x, top + down(point.y) - y);
      if (distance < best) [found, best] = [place, distance];
    });
    return found;
  };

  const describe = (point: ScatterPoint) =>
    [
      `${xLabel} ${formatX(point.x)}`,
      `${yLabel} ${formatValue(point.y)}`,
      ...(many ? [seriesOf(point).label] : []),
    ].join(', ');
  const current = drawn[cursor.current];
  const valueText = current ? `${current.label}: ${describe(current)}` : '';

  const picked = cursor.active === null ? undefined : drawn[cursor.active];
  const tooltip: TooltipPoint | null = picked
    ? {
        id: `${picked.key}|${picked.label}|${describe(picked)}`,
        placement: 'above',
        inverse: false,
        x: start + across(picked.x) * span,
        y: top + down(picked.y) - 4,
        content: (
          <TooltipRows
            title={picked.label}
            rows={[
              { key: 'x', name: xLabel, value: formatX(picked.x) },
              { key: 'y', name: yLabel, value: formatValue(picked.y) },
              ...(many
                ? [
                    {
                      key: 'series',
                      name: seriesOf(picked).label,
                      value: '',
                      color: seriesOf(picked).color,
                    },
                  ]
                : []),
            ]}
          />
        ),
      }
    : null;

  return (
    <ChartFrame
      {...props}
      height={height}
      width={width}
      onWidth={setWidth}
      empty={empty}
      emptyLabel={emptyMessage}
      legendLabel={legendLabel}
      legend={series ? painted.map((each) => ({ ...each, shape: 'dot' })) : []}
      cursor={cursor}
      valueText={valueText}
      note={references.map((each) => `${each.label}: ${formatValue(each.value)}`).join(', ')}
      tooltip={tooltip}
      onPoint={(x, y) => cursor.pick(nearest(x, y))}
      onTap={(x, y) => {
        const place = nearest(x, y);
        cursor.pick(!onSelect && place === cursor.active ? null : place);
        onSelect?.(drawn[place]!, order[place]!);
      }}
      onActivate={onSelect && (() => onSelect(drawn[cursor.current]!, order[cursor.current]!))}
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
        {drawn.map((point, place) => (
          <Dot
            key={keys[place]}
            x={across(point.x) * span}
            y={down(point.y)}
            color={seriesOf(point).color}
            active={place === cursor.active}
          />
        ))}
      </View>
      <View className="absolute bottom-0 h-4" style={{ left: start, width: span }}>
        <BottomLabels
          width={span}
          labels={(empty ? [] : xScale.ticks).map((tick) => ({
            key: String(tick),
            label: formatX(tick),
            at: across(tick),
          }))}
        />
      </View>
    </ChartFrame>
  );
}
