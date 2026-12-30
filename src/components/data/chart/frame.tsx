import { View, type AccessibilityActionEvent, type ViewProps } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade } from '../../../lib/motion';
import { Text } from '../../typography/text';
import { ChartLegend, type LegendItem } from './legend';
import { ChartTooltip, type TooltipPoint } from './tooltip';
import type { ChartCursor } from './use-chart-cursor';
import { useGlide } from './use-glide';

export interface ChartFrameProps extends Omit<ViewProps, 'children'> {
  className?: string;
  'aria-label'?: string | undefined;
  height: number;
  /** The width of the plot, `0` until it is measured. */
  width: number;
  onWidth: (width: number) => void;
  empty: boolean;
  emptyLabel: string;
  legendLabel: string;
  legend: LegendItem[];
  cursor: ChartCursor;
  /** Reads out the point of the cursor. */
  valueText: string;
  /** Said after the name, such as the reference lines. */
  note?: string | undefined;
  tooltip: TooltipPoint | null;
  /** The points run downwards, so a drag down picks, after a long press. */
  vertical?: boolean;
  /** A finger moved onto a place in the plot. */
  onPoint: (x: number, y: number) => void;
  /** A tap on a place in the plot. */
  onTap: (x: number, y: number) => void;
  /** A screen reader activates the point it reads. */
  onActivate?: (() => void) | undefined;
  /** Further actions of a screen reader, such as picking one series of a stack. */
  actions?: { name: string; label: string; run: () => void }[];
  /** The drawing: screen readers are told about it in words. */
  children: React.ReactNode;
}

const motion = fade('quick', 'fast');
const testID = 'chart-plot';

/**
 * What every chart is made of: the legend, the plot, which a screen reader steps
 * through point by point, and the tooltip.
 */
export function ChartFrame({
  className,
  'aria-label': label = 'Chart',
  height,
  width,
  onWidth,
  empty,
  emptyLabel,
  legendLabel,
  legend,
  cursor,
  valueText,
  note,
  tooltip,
  vertical = false,
  onPoint,
  onTap,
  onActivate,
  actions = [],
  children,
  ...props
}: ChartFrameProps) {
  // A sideways drag reads the points; up and down scrolls the page. Where the
  // points run downwards it takes a long press first. (The Worklets plugin does
  // not take a spread in a hook's config, so both ways are spelled out.)
  const downwards = usePanGesture({
    enabled: !empty && vertical,
    runOnJS: true,
    testID: 'chart-drag-down',
    activateAfterLongPress: 200,
    onActivate: (event) => onPoint(event.x, event.y),
    onUpdate: (event) => onPoint(event.x, event.y),
  });
  const sideways = usePanGesture({
    enabled: !empty && !vertical,
    runOnJS: true,
    testID: 'chart-drag',
    activeOffsetX: [-8, 8],
    failOffsetY: [-10, 10],
    onActivate: (event) => onPoint(event.x, event.y),
    onUpdate: (event) => onPoint(event.x, event.y),
  });
  const tap = useTapGesture({
    enabled: !empty,
    runOnJS: true,
    testID: 'chart-tap',
    onDeactivate: (event) => {
      if (!event.canceled) onTap(event.x, event.y);
    },
  });
  const gesture = useCompetingGestures(sideways, downwards, tap);
  const tall = useGlide(height);
  const size = useAnimatedStyle(() => ({ height: tall.value }));

  const onAction = (event: AccessibilityActionEvent) => {
    const { actionName } = event.nativeEvent;
    if (actionName === 'increment') cursor.step(1);
    else if (actionName === 'decrement') cursor.step(-1);
    else if (actionName === 'activate') onActivate?.();
    else actions.find((action) => action.name === actionName)?.run();
  };
  const name = [label, note].filter(Boolean).join('. ');

  return (
    <View {...props} className={cn('w-full min-w-0', className)}>
      <ChartLegend items={legend} label={legendLabel} />
      <View>
        <GestureDetector gesture={gesture}>
          <Animated.View
            testID={testID}
            accessible
            {...(empty
              ? { accessibilityLabel: `${name}: ${emptyLabel}` }
              : {
                  accessibilityRole: 'adjustable' as const,
                  accessibilityLabel: name,
                  accessibilityValue: { text: valueText },
                  accessibilityActions: [
                    { name: 'increment' },
                    { name: 'decrement' },
                    ...(onActivate ? [{ name: 'activate' }] : []),
                    ...actions.map(({ name: id, label: text }) => ({ name: id, label: text })),
                  ],
                  onAccessibilityAction: onAction,
                  onAccessibilityEscape: () => cursor.pick(null),
                })}
            // Without this an empty box would not take touches on Android.
            collapsable={false}
            style={size}
            onLayout={(event) => onWidth(event.nativeEvent.layout.width)}
          >
            <View
              className="absolute inset-0"
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {width > 0 ? children : null}
            </View>
            {empty ? (
              <AnimatedView
                entering={motion.entering}
                exiting={motion.exiting}
                pointerEvents="none"
                className="absolute inset-0 items-center justify-center p-4"
              >
                <Text size="sm" tone="muted" className="text-center">
                  {emptyLabel}
                </Text>
              </AnimatedView>
            ) : null}
          </Animated.View>
        </GestureDetector>
        <ChartTooltip point={tooltip} space={width} />
      </View>
    </View>
  );
}
