import { useMemo } from 'react';
import {
  useAnimatedScrollHandler,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

export interface AppBarScroll {
  /** How far the page is scrolled. Take it out before using it in a worklet of your own. */
  offset: SharedValue<number>;
  /** How far it has to be for the large title to be gone under the bar. */
  collapse: SharedValue<number>;
  /** For the `onScroll` of the page's `Animated.ScrollView` or list. */
  onScroll: ReturnType<typeof useAnimatedScrollHandler>;
}

/** Ties an `AppBar` to the page that scrolls under it. */
export function useAppBarScroll(): AppBarScroll {
  const offset = useSharedValue(0);
  const collapse = useSharedValue(48);
  const onScroll = useAnimatedScrollHandler((event) => {
    offset.set(event.contentOffset.y);
  });
  return useMemo(() => ({ offset, collapse, onScroll }), [offset, collapse, onScroll]);
}
