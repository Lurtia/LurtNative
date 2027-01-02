import { View } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { fade, layout } from '../../../lib/motion';
import { Text } from '../../typography/text';
import type { PaintedSeries } from './series-colors';

export type LegendShape = 'dot' | 'line' | 'dashed';

export interface LegendItem extends PaintedSeries {
  shape: LegendShape;
}

const motion = fade('quick', 'fast');

function Swatch({ shape, color }: { shape: LegendShape; color: string }) {
  if (shape === 'dot') {
    return <View className="size-2 rounded-full" style={{ backgroundColor: color }} />;
  }
  if (shape === 'line') {
    return <View className="h-1 w-4 rounded-full" style={{ backgroundColor: color }} />;
  }
  return (
    <View className="h-1 w-4 flex-row justify-between">
      <View className="h-1 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      <View className="h-1 w-1.5 rounded-full" style={{ backgroundColor: color }} />
    </View>
  );
}

/**
 * Which colour is which. One series needs no legend: the chart's name says what
 * it shows. It folds open with the second series, and shut again.
 */
export function ChartLegend({ items, label }: { items: LegendItem[]; label: string }) {
  return (
    <AutoHeight>
      {items.length > 1 ? (
        <AnimatedView
          entering={motion.entering}
          exiting={motion.exiting}
          accessibilityRole="list"
          accessibilityLabel={label}
          className="flex-row flex-wrap gap-x-5 gap-y-1 pb-4"
        >
          {items.map((item) => (
            <AnimatedView
              key={item.key}
              entering={motion.entering}
              exiting={motion.exiting}
              layout={layout()}
              accessible
              accessibilityLabel={item.label}
              className="flex-row items-center gap-2"
            >
              <Swatch shape={item.shape} color={item.color} />
              <Text size="xs" weight="medium" tone="muted">
                {item.label}
              </Text>
            </AnimatedView>
          ))}
        </AnimatedView>
      ) : null}
    </AutoHeight>
  );
}
