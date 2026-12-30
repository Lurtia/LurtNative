import { Pressable, StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { useColor } from '../../../theme/use-theme';

/** The dimmed page behind a dialog or a drawer. */
export function Backdrop({
  progress,
  onPress,
  label,
}: {
  progress: SharedValue<number>;
  /** Left out, a press on it does nothing. */
  onPress?: () => void;
  /** Makes it a button of this name, where what it covers may have none of its own. */
  label?: string;
}) {
  const color = useColor('overlay');
  const style = useAnimatedStyle(() => ({ opacity: progress.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]}>
      <Pressable
        testID="backdrop"
        role={label === undefined ? undefined : 'button'}
        aria-label={label}
        // Without a name it is left to the button and the escape gesture of the panel.
        accessible={label !== undefined}
        importantForAccessibility={label === undefined ? 'no' : 'yes'}
        style={StyleSheet.absoluteFill}
        onPress={onPress}
      />
    </Animated.View>
  );
}
