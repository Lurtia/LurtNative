// Android: the pull of `SwipeRefreshLayout` cannot be followed from JavaScript, so
// the gesture is one of our own, beside the scroll of the list, and the Spinner
// comes down over the list in a circle, as the indicator of the platform does.
import { cloneElement, useEffect, useState } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { Collapse } from '../../../lib/collapse';
import { timing } from '../../../lib/motion';
import { useScreenReader } from '../../../lib/use-screen-reader';
import { Spinner } from '../../feedback/spinner';
import { Button } from '../../forms/button/button';
import { Frame, useList, type PullProps } from './list';
import { judgePull, pullDistance, threshold } from './pull';

/** The width and height of the circle. */
const circle = 40;
// Built here, as the worklets of the gesture cannot call the helper.
const settle = timing('base');

export function GesturePull({
  refreshing,
  onRefresh,
  refreshLabel,
  disabled,
  children,
}: PullProps) {
  // TalkBack cannot pull: the gesture is ours, and no list offers it to it.
  const reader = useScreenReader();
  const reduced = useReducedMotion();
  const { offset, ref } = useList(children);
  // How far down the circle is, from just above the list.
  const pull = useSharedValue(refreshing ? threshold : 0);
  const busy = useSharedValue(refreshing);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  // Counts the releases, so that one its caller does not take up goes back too.
  const [releases, setReleases] = useState(0);
  useEffect(() => {
    busy.set(refreshing);
    pull.set(withTiming(refreshing ? threshold : 0, settle));
  }, [refreshing, releases, busy, pull]);
  const release = () => {
    onRefresh();
    setReleases((count) => count + 1);
  };

  // There is no spinner turning out of sight.
  const [shown, setShown] = useState(refreshing);
  useAnimatedReaction(
    () => pull.get() > 0,
    (now, before) => {
      if (now !== before) scheduleOnRN(setShown, now);
    },
  );

  const native = Gesture.Native();
  const pan = Gesture.Pan()
    .withTestId('pull')
    .enabled(!disabled && !refreshing)
    // It takes a touch only once it is seen to pull down a list at its top. The
    // scroll waits for that, so that a pull that goes back up does not move it.
    .manualActivation(true)
    .blocksExternalGesture(native)
    .onTouchesDown((event, state) => {
      'worklet';
      const touch = event.allTouches[0];
      if (event.numberOfTouches > 1 || !touch) return;
      startX.set(touch.absoluteX);
      startY.set(touch.absoluteY);
      if (offset.value > 0) state.fail();
    })
    .onTouchesMove((event, state) => {
      'worklet';
      const touch = event.allTouches[0];
      if (!touch) return;
      const verdict = judgePull(
        touch.absoluteX - startX.get(),
        touch.absoluteY - startY.get(),
        offset.value,
      );
      if (verdict === 'pull') state.activate();
      if (verdict === 'leave') state.fail();
    })
    .onUpdate((event) => {
      'worklet';
      if (busy.get()) return;
      pull.set(pullDistance(event.translationY));
    })
    .onEnd((_event, success) => {
      'worklet';
      const far = success && !busy.get() && pull.get() >= threshold;
      pull.set(withTiming(far || busy.get() ? threshold : 0, settle));
      if (far) scheduleOnRN(release);
    });

  const follow = useAnimatedStyle(() => {
    const far = Math.min(pull.get() / threshold, 1);
    // Under reduced motion it only fades, where it rests.
    return {
      opacity: reduced ? far : Math.min(far * 2, 1),
      transform: [
        { translateY: reduced ? threshold : pull.get() },
        { scale: reduced ? 1 : 0.5 + far / 2 },
      ],
    };
  });

  return (
    <GestureDetector gesture={pan}>
      <Frame
        header={
          <Collapse open={reader}>
            <Button variant="ghost" disabled={disabled || refreshing} onPress={onRefresh}>
              {refreshLabel}
            </Button>
          </Collapse>
        }
        indicator={
          <AnimatedView
            testID="pull-indicator"
            className="items-center justify-center rounded-full bg-surface-raised shadow-soft-4"
            style={[{ position: 'absolute', top: -circle, width: circle, height: circle }, follow]}
          >
            {shown || refreshing ? <Spinner size="md" label={null} testID="pull-spinner" /> : null}
          </AnimatedView>
        }
      >
        <GestureDetector gesture={native}>
          {cloneElement(children, {
            ref,
            scrollEventThrottle: children.props.scrollEventThrottle ?? 16,
            // The stretch of the list would pull against the indicator.
            overScrollMode: children.props.overScrollMode ?? 'never',
          })}
        </GestureDetector>
      </Frame>
    </GestureDetector>
  );
}
