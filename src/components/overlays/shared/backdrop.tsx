import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useColor } from '../../../theme/use-theme';

/** The dimmed page behind a dialog or a drawer. */
export function Backdrop({
  progress,
  onPress,
}: {
  progress: SharedValue<number>;
  /** Left out, a press on it does nothing. */
  onPress?: () => void;
}) {
  const color = useColor('overlay');
  const style = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]}>
      <Pressable
        testID="backdrop"
        // What it covers has a button of its own, and takes the escape gesture.
        accessible={false}
        importantForAccessibility="no"
        style={StyleSheet.absoluteFill}
        onPress={onPress}
      />
    </Animated.View>
  );
}
