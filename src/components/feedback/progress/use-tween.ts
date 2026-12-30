import { useEffect, useRef, useState } from 'react';

import { durations } from '../../../theme/tokens';

// The standard ease, near enough for a figure that counts.
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * A number that goes to `target` over a moment instead of jumping there. It
 * starts at it, and jumps under reduced motion.
 */
export function useTween(target: number, still: boolean) {
  const [shown, setShown] = useState(target);
  const latest = useRef(target);

  useEffect(() => {
    const from = latest.current;
    if (still || from === target) {
      latest.current = target;
      setShown(target);
      return;
    }
    let frame = 0;
    let start: number | undefined;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min((now - start) / durations.slow, 1);
      latest.current = t === 1 ? target : from + (target - from) * ease(t);
      setShown(latest.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, still]);

  return shown;
}
