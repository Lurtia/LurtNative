import {
  cubicBezier,
  Easing,
  FadeIn,
  FadeOut,
  Keyframe,
  LinearTransition,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';

import { durations, easings } from '../theme/tokens';

export type Duration = keyof typeof durations;
export type Ease = keyof typeof easings;

type Curve = readonly [number, number, number, number];

const curve = (ease: Ease) => easings[ease] as unknown as Curve;

/** A curve for `withTiming` and layout animations. */
export const bezier = (ease: Ease) => Easing.bezier(...curve(ease));

/**
 * The config of a `withTiming` that only changes colour or opacity, which stays
 * under reduced motion. Use `movement` for what moves, scales or resizes.
 */
export function timing(duration: Duration, ease: Ease = 'standard') {
  return {
    duration: durations[duration],
    easing: bezier(ease),
    reduceMotion: ReduceMotion.Never,
  };
}

/** The config of a `withTiming` that moves something: under reduced motion it jumps. */
export function movement(duration: Duration, ease: Ease = 'standard') {
  return { ...timing(duration, ease), reduceMotion: ReduceMotion.System };
}

/**
 * The CSS transition of a state change (hover, press, focus, checked), the
 * `motion-state` of the web library. A press answers faster than a hover.
 * Colours and opacity only, so it holds under reduced motion.
 */
export function stateTransition(properties: string[], pressed = false) {
  return {
    transitionProperty: properties,
    transitionDuration: pressed ? durations.instant : durations.quick,
    transitionTimingFunction: cubicBezier(...curve('standard')),
  } as object;
}

/** The same for something that moves; under reduced motion it changes at once. */
export function moveTransition(properties: string[], duration: Duration, reduced: boolean) {
  return {
    transitionProperty: properties,
    transitionDuration: reduced ? 0 : durations[duration],
    transitionTimingFunction: cubicBezier(...curve('standard')),
  } as object;
}

/**
 * The springs of what a finger can throw, such as a sheet: they start from rest,
 * keep the speed of a swipe and do not bounce. The web library has no token for
 * them.
 */
export const springs = {
  open: { mass: 1, stiffness: 320, damping: 36, overshootClamping: true },
  close: { mass: 1, stiffness: 380, damping: 39, overshootClamping: true },
} as const;

/** Fades in and out, the `motion-fade` of the web library. Exits are shorter. */
export function fade(enter: Duration = 'quick', exit: Duration = 'fast') {
  return {
    entering: FadeIn.duration(durations[enter])
      .easing(bezier('enter'))
      .reduceMotion(ReduceMotion.Never),
    exiting: FadeOut.duration(durations[exit])
      .easing(bezier('exit'))
      .reduceMotion(ReduceMotion.Never),
  };
}

/** What is beside something that comes or goes moves over instead of jumping. */
export const layout = (duration: Duration = 'base') =>
  LinearTransition.duration(durations[duration])
    .easing(bezier('standard'))
    .reduceMotion(ReduceMotion.System);

/** A fade with a small slide or scale, which reduced motion turns into a plain fade. */
export function usePresenceMotion({
  translateY = 0,
  scale = 1,
  enter = 'quick',
  exit = 'fast',
}: {
  translateY?: number;
  scale?: number;
  enter?: Duration;
  exit?: Duration;
}) {
  const reduced = useReducedMotion();
  if (reduced) return fade(enter, exit);
  const away = { opacity: 0, transform: [{ translateY }, { scale }] };
  const rest = { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] };
  return {
    entering: new Keyframe({
      0: away,
      100: { ...rest, easing: bezier('emphasized') },
    }).duration(durations[enter]),
    exiting: new Keyframe({
      0: rest,
      100: { ...away, easing: bezier('exit') },
    }).duration(durations[exit]),
  };
}
