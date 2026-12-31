import LoaderCircle from 'lucide-react-native/icons/loader-circle';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useCycle } from './use-cycle';

/**
 * The turning mark of something in progress: two revolutions that speed up and
 * slow down, or one steady turn a second under reduced motion.
 */
export function Spinner({ size, color }: { size: number; color: string }) {
  const progress = useCycle(2000);
  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 720}deg` }],
  }));
  return (
    <Animated.View style={[{ width: size, height: size }, turn]} testID="spinner">
      <LoaderCircle size={size} color={color} />
    </Animated.View>
  );
}
