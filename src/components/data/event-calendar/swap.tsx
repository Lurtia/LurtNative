import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { I18nManager, View } from 'react-native';
import {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { movement, timing } from '../../../lib/motion';

/** How far what comes in has to travel. */
const travel = 32;

/**
 * Fades what it shows out and then the next in, so that the two are never read
 * over each other. A new `id` is what makes it the next one. `from` is the side
 * the next one comes from: 1 for the end, -1 for the start, 0 for neither.
 */
export function Swap({
  id,
  from = 0,
  className,
  children,
}: {
  id: string;
  from?: number;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState({ id, children });
  // What is on its way out stays as it last was.
  if (shown.id === id && shown.children !== children) setShown({ id, children });
  const leaving = shown.id !== id;

  const opacity = useSharedValue(1);
  const offset = useSharedValue(0);
  const next = useRef({ id, children, from });
  useLayoutEffect(() => {
    next.current = { id, children, from };
  });
  const [show] = useState(() => () => {
    setShown({ id: next.current.id, children: next.current.children });
  });

  useEffect(() => {
    if (leaving) {
      opacity.value = withTiming(0, timing('instant', 'exit'), (finished) => {
        'worklet';
        if (finished) scheduleOnRN(show);
      });
      return;
    }
    // While it cannot be seen yet, it is put where it travels from.
    const side = (I18nManager.isRTL ? -1 : 1) * next.current.from;
    if (opacity.value === 0 && !reduced) offset.value = side * travel;
    opacity.value = withTiming(1, timing('quick', 'enter'));
    offset.value = withTiming(0, movement('base', 'emphasized'));
  }, [leaving, reduced, opacity, offset, show]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateX: offset.value }],
  }));

  return (
    <AnimatedView className={className} style={style} pointerEvents={leaving ? 'none' : 'auto'}>
      {/* What goes with the old one goes at once: it has already faded. */}
      <LayoutAnimationConfig skipExiting key={shown.id}>
        <View>{leaving ? shown.children : children}</View>
      </LayoutAnimationConfig>
    </AnimatedView>
  );
}
