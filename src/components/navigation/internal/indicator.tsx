import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { cn } from '../../../lib/cn';

/**
 * The drawing of `useIndicator`, behind the items: put it before them, in the
 * view they are measured in.
 */
export function Indicator({
  style,
  className,
  testID,
}: {
  style: AnimatedStyle<ViewStyle>;
  className: string;
  testID?: string;
}) {
  return (
    // Left to right whatever the app is: it is placed by measured coordinates.
    <View aria-hidden pointerEvents="none" style={styles.layer}>
      <Animated.View testID={testID} style={[styles.indicator, style]}>
        <View className={cn('flex-1', className)} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, direction: 'ltr' },
  indicator: { position: 'absolute', top: 0, left: 0 },
});
