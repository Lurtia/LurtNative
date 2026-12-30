import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

// The two halves of the turn of the web library's spinner and loading line: they
// leave slowly, speed up and arrive slowly again, and meet without a seam.
const first = Easing.bezier(0.5, 0.225, 0.5, 0.225);
const second = Easing.bezier(0.5, 0.775, 0.5, 0.775);

/**
 * A value that runs from 0 to 1 again and again, for the only sign of progress:
 * under reduced motion it keeps going, at a steady pace.
 */
export function useCycle(period: number, steadyPeriod = period) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    const config = { reduceMotion: ReduceMotion.Never };
    progress.value = 0;
    progress.value = reduced
      ? withRepeat(
          withTiming(1, { ...config, duration: steadyPeriod, easing: Easing.linear }),
          -1,
          false,
          undefined,
          ReduceMotion.Never,
        )
      : withRepeat(
          withSequence(
            ReduceMotion.Never,
            withTiming(0.5, { ...config, duration: period / 2, easing: first }),
            withTiming(1, { ...config, duration: period / 2, easing: second }),
          ),
          -1,
          false,
          undefined,
          ReduceMotion.Never,
        );
    return () => cancelAnimation(progress);
  }, [period, steadyPeriod, reduced, progress]);

  return progress;
}
