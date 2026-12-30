// The rules of the pull of Android, as `SwipeRefreshLayout` has them.

/** How far down the circle has to be for a release to refresh. */
export const threshold = 64;
/** It goes no further, however far the finger does. */
const furthest = 96;
/** A finger that has moved this far has said where it is going. */
const slop = 4;

/** What a finger that has moved so far from where it came down is up to. */
export function judgePull(dx: number, dy: number, offset: number): 'pull' | 'leave' | 'wait' {
  'worklet';
  if (offset > 0 || dy < -slop || (Math.abs(dx) > slop && Math.abs(dx) >= dy)) return 'leave';
  return dy > slop ? 'pull' : 'wait';
}

/** Half as far as the finger, and much less once past the threshold. */
export function pullDistance(dragged: number) {
  'worklet';
  const half = Math.max(dragged, 0) / 2;
  if (half <= threshold) return half;
  return Math.min(threshold + (half - threshold) / 4, furthest);
}
