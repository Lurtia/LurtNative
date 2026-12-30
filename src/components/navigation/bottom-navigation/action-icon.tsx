import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { timing } from '../../../lib/motion';

/** How small an icon is when it is out of sight. */
const away = 0.2;

/**
 * The icon of the action, which takes turns: a new `name` scales the old icon
 * down and out, then the new one up and in. A change while that runs carries on
 * from where the icon is. Under reduced motion the two only fade.
 */
export function ActionIcon({ name, children }: { name: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(1);
  const [shown, setShown] = useState({ name, icon: children });
  const leaving = shown.name !== name;
  // While it leaves, the icon that was there: the caller has the next one already.
  if (!leaving && shown.icon !== children) setShown({ name, icon: children });

  const latest = useRef({ name, icon: children });
  useEffect(() => {
    latest.current = { name, icon: children };
  }, [name, children]);
  const takeOver = useCallback(() => setShown(latest.current), []);

  useEffect(() => {
    progress.value = leaving
      ? withTiming(0, timing('quick', 'exit'), (finished) => {
          if (finished) scheduleOnRN(takeOver);
        })
      : withTiming(1, timing('base', 'emphasized'));
  }, [leaving, name, progress, takeOver]);

  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: reduced ? 1 : away + (1 - away) * progress.value }],
  }));

  return (
    <Animated.View testID="bottom-navigation-action-icon" style={style}>
      {leaving ? shown.icon : children}
    </Animated.View>
  );
}
