import { useEffect } from 'react';
import { useSharedValue, withTiming } from 'react-native-reanimated';

import { movement } from '../../../lib/motion';

/** A number that moves to where it is told. Under reduced motion it jumps. */
export function useGlide(target: number, from: number = target) {
  const value = useSharedValue(from);
  useEffect(() => {
    value.value = withTiming(target, movement('base'));
  }, [target, value]);
  return value;
}
