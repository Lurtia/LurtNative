// iOS: the gesture, the bounce and the gap are those of `UIRefreshControl`, whose
// own spinner is made invisible. The Spinner of the library takes its place and
// follows the scroll.
import { cloneElement, useEffect, useState } from 'react';
import { RefreshControl } from 'react-native';
import {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { timing } from '../../../lib/motion';
import { Spinner } from '../../feedback/spinner';
import { Frame, useList, type PullProps } from './list';

/** The height of the gap that `UIRefreshControl` holds open. */
const gap = 60;
/** Half of the spinner. */
const half = 12;
// Invisible, but not the zero that React Native reads as no colour at all.
const unseen = '#ffffff00';

export function NativePull({ refreshing, onRefresh, disabled, children }: PullProps) {
  const reduced = useReducedMotion();
  const { offset, ref } = useList(children);
  const inset = children.props.contentInset?.top ?? 0;
  // 1 while refreshing, whatever the scroll, and fading to 0 after.
  const held = useSharedValue(refreshing ? 1 : 0);
  useEffect(() => {
    held.set(withTiming(refreshing ? 1 : 0, timing('quick')));
  }, [refreshing, held]);

  // There is no spinner turning out of sight.
  const [shown, setShown] = useState(refreshing);
  useAnimatedReaction(
    () => held.get() > 0 || -(offset.value + inset) > 1,
    (now, before) => {
      if (now !== before) scheduleOnRN(setShown, now);
    },
  );

  const follow = useAnimatedStyle(() => {
    const pulled = -(offset.value + inset);
    const hold = held.get();
    // Half way down the gap; while refreshing it scrolls away with the list.
    const middle = pulled / 2;
    const center = middle + hold * (Math.min(middle, pulled - gap / 2) - middle);
    const seen = Math.max(hold, Math.min(Math.max(pulled / gap, 0), 1));
    return {
      opacity: seen,
      transform: [{ translateY: center - half }, { scale: reduced ? 1 : 0.5 + seen / 2 }],
    };
  });

  return (
    <Frame
      indicator={
        <AnimatedView testID="pull-indicator" style={follow}>
          {shown || refreshing ? <Spinner size="md" label={null} testID="pull-spinner" /> : null}
        </AnimatedView>
      }
    >
      {cloneElement(children, {
        ref,
        scrollEventThrottle: children.props.scrollEventThrottle ?? 16,
        // iOS cannot switch a `RefreshControl` off, so it is taken away.
        refreshControl:
          disabled && !refreshing ? undefined : (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={unseen} />
          ),
      })}
    </Frame>
  );
}
