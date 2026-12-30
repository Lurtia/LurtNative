import { useState } from 'react';

import { useControllableState } from '../../../lib/use-controllable-state';
import type { ChartBaseProps } from './types';

export interface CursorOptions extends Pick<
  ChartBaseProps,
  'activeIndex' | 'defaultActiveIndex' | 'onActiveIndexChange'
> {
  count: number;
  /** The point the screen reader starts from. */
  start: number;
}

/** Which point of a chart is picked. */
export function useChartCursor({
  activeIndex,
  defaultActiveIndex = null,
  onActiveIndexChange,
  count,
  start,
}: CursorOptions) {
  const [raw, setRaw] = useControllableState<number | null>(
    activeIndex,
    defaultActiveIndex,
    onActiveIndexChange,
  );
  const clamp = (index: number) => Math.max(0, Math.min(count - 1, index));
  const active = raw === null || count === 0 ? null : clamp(raw);
  // Where the screen reader carries on from once nothing shows any more.
  const [last, setLast] = useState<number | null>(active);
  if (active !== null && active !== last) setLast(active);
  const current = active ?? clamp(last ?? start);

  const pick = (index: number | null) => {
    const next = index === null || count === 0 ? null : clamp(index);
    if (next !== active) setRaw(next);
  };
  /** One point on or back; the first step shows the one it starts from. */
  const step = (by: 1 | -1) => pick(active === null ? current : current + by);

  return { active, current, count, pick, step };
}

export type ChartCursor = ReturnType<typeof useChartCursor>;
