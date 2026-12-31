import { I18nManager } from 'react-native';
import { Keyframe } from 'react-native-reanimated';

import { bezier, fade } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';

// How a calendar goes from one month or week to another.

/** The new one comes once the old one is gone: two are not read over each other. */
export const leaving = fade('quick', 'instant').exiting;
export const arriving = fade('quick').entering.delay(durations.instant);

/** It comes from the side it was on. */
export function slide(direction: number) {
  const from = (I18nManager.isRTL ? -1 : 1) * direction * 32;
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateX: from }] },
    100: { opacity: 1, transform: [{ translateX: 0 }], easing: bezier('emphasized') },
  })
    .duration(durations.base)
    .delay(durations.instant);
}
