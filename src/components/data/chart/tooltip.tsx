import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, movement, timing } from '../../../lib/motion';
import { Text } from '../../typography/text';

export interface TooltipPoint {
  /** New with every change of the content, which then cross-fades. */
  id: string;
  /** The point it speaks of, from the start and the top of the plot. */
  x: number;
  y: number;
  /** Over the point, or beside a line that runs through the whole plot. */
  placement: 'above' | 'side';
  /** The dark bubble of a single value, rather than the card of several. */
  inverse: boolean;
  content: ReactNode;
}

const gap = { above: 6, side: 16 };
const swap = fade('fast', 'fast');

/** Where the bubble goes, inside the plot as far as it fits. */
export function place(point: TooltipPoint, width: number, height: number, space: number) {
  const inside = (x: number) => Math.max(0, Math.min(x, space - width));
  if (point.placement === 'side') {
    const before = point.x - gap.side - width;
    return { x: inside(before >= 0 ? before : point.x + gap.side), y: 12 };
  }
  const above = point.y - gap.above - height;
  return { x: inside(point.x - width / 2), y: above >= 0 ? above : point.y + gap.above * 2 };
}

/**
 * The values of the picked point, gliding after it. Hidden from screen readers:
 * the plot reads the point out.
 */
export function ChartTooltip({ point, space }: { point: TooltipPoint | null; space: number }) {
  // Kept while it fades out.
  const [last, setLast] = useState(point);
  if (point && (point.id !== last?.id || point.x !== last.x || point.y !== last.y)) {
    setLast(point);
  }
  const shown = point ?? last;
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const opacity = useSharedValue(0);
  const wasOpen = useRef(false);

  const spot = shown && size ? place(shown, size.width, size.height, space) : null;
  const open = point !== null && spot !== null;
  const spotX = spot?.x;
  const spotY = spot?.y;
  const sizeWidth = size?.width;
  const sizeHeight = size?.height;

  useEffect(() => {
    if (spotX === undefined || spotY === undefined) return;
    // It opens where it belongs, and only then glides.
    const to = (value: number) => (wasOpen.current ? withTiming(value, movement('base')) : value);
    x.value = to(spotX);
    y.value = to(spotY);
    width.value = to(sizeWidth!);
    height.value = to(sizeHeight!);
  }, [spotX, spotY, sizeWidth, sizeHeight, x, y, width, height]);

  useEffect(() => {
    wasOpen.current = open;
    opacity.value = withTiming(open ? 1 : 0, timing(open ? 'quick' : 'fast'));
  }, [open, opacity]);

  const style = useAnimatedStyle(() => ({
    left: x.value,
    top: y.value,
    width: width.value,
    height: height.value,
    opacity: opacity.value,
  }));

  if (!shown) return null;
  return (
    <AnimatedView
      testID="chart-tooltip"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn(
        'absolute overflow-hidden rounded-lg',
        shown.inverse ? 'bg-text shadow-float-label' : 'bg-button-secondary shadow-soft-5',
      )}
      style={style}
    >
      {/* Wider than the bubble, so the content takes the size it wants. */}
      <View className="absolute left-0 top-0" style={{ width: Math.max(space, 240) }}>
        <AnimatedView
          key={shown.id}
          entering={swap.entering}
          exiting={swap.exiting}
          className={cn('absolute left-0 top-0 px-3', shown.inverse ? 'py-2' : 'py-2.5')}
          onLayout={(event) => {
            const { width: w, height: h } = event.nativeEvent.layout;
            setSize((was) =>
              was?.width === w && was.height === h ? was : { width: w, height: h },
            );
          }}
        >
          {shown.content}
        </AnimatedView>
      </View>
    </AnimatedView>
  );
}

/** One value: what it is of, and the figure. */
export function TooltipValue({ title, value }: { title: string; value: string }) {
  return (
    <View className="gap-0.5">
      <Text size="2xs" className="text-bg">
        {title}
      </Text>
      <Text size="sm" weight="semibold" className="text-bg">
        {value}
      </Text>
    </View>
  );
}

export interface TooltipRow {
  key: string;
  name: string;
  value: string;
  color?: string;
  /** The one that is meant, of several. */
  picked?: boolean;
}

/** The values of every series at a point. */
export function TooltipRows({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <View className="gap-1">
      <Text size="2xs" tone="muted">
        {title}
      </Text>
      {rows.map((row) => (
        <View
          key={row.key}
          // Its room is there picked or not, so nothing shifts.
          className={cn(
            '-mx-1.5 flex-row items-center gap-2 rounded-xs px-1.5',
            row.picked && 'bg-accent-soft',
          )}
        >
          {row.color ? (
            <View className="size-2 rounded-full" style={{ backgroundColor: row.color }} />
          ) : null}
          <Text size="xs" tone="muted">
            {row.name}
          </Text>
          <Text size="xs" weight="semibold">
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}
