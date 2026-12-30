import { useCallback, useEffect, useState } from 'react';
import type { ViewStyle } from 'react-native';
import { cubicBezier } from 'react-native-reanimated';

import { durations, easings } from '../../../theme/tokens';

const standard = cubicBezier(...(easings.standard as unknown as [number, number, number, number]));

/**
 * How the row the pill is heading to turns: in a short change once the pill,
 * which covers most of the way at once, is nearly there. Turned earlier, it
 * would be white on white.
 */
export const arrival = (properties: string[]) =>
  ({
    transitionProperty: properties,
    transitionDuration: durations.fast,
    transitionDelay: durations.instant,
    transitionTimingFunction: standard,
  }) as object;

/**
 * The pill that slides from one row of the sidebar to another. At rest the
 * selected row paints itself, so that it stays on its row however the rows above
 * open, fold or narrow; the pill waits under it, unseen, and shows only on the
 * way to the next one.
 */
export function useTravel(target: string | null, height: number, reduced: boolean) {
  const [places, setPlaces] = useState<Record<string, number>>({});
  const [last, setLast] = useState(target);
  const [to, setTo] = useState<string | null>(null);

  if (last !== target) {
    setLast(target);
    const known =
      !reduced &&
      last !== null &&
      target !== null &&
      places[last] !== undefined &&
      places[target] !== undefined;
    setTo(known ? target : null);
  }

  useEffect(() => {
    if (to === null) return;
    const timer = setTimeout(() => setTo(null), durations.base);
    return () => clearTimeout(timer);
  }, [to]);

  const place = useCallback((key: string, y: number) => {
    setPlaces((now) => (now[key] === y ? now : { ...now, [key]: y }));
  }, []);

  const style = {
    opacity: to === null ? 0 : 1,
    // As wide as the nav, which the rail narrows without measuring.
    width: '100%',
    height,
    transform: [{ translateY: (target === null ? undefined : places[target]) ?? 0 }],
    transitionProperty: ['transform'],
    transitionDuration: to === null ? 0 : durations.base,
    transitionTimingFunction: standard,
  } as object as ViewStyle;

  return { place, style, to };
}
