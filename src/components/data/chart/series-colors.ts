import { useState } from 'react';

import { useColor } from '../../../theme/use-theme';
import type { ChartSeries } from './types';

export interface PaintedSeries extends ChartSeries {
  /** Which of the fixed colours it holds, from 0. */
  slot: number;
  color: string;
}

/** Gives every key a slot of its own. The same map comes back if nothing changed. */
function assign(slots: ReadonlyMap<string, number>, series: readonly ChartSeries[]) {
  const next = new Map(slots);
  const taken = new Set<number>();
  const rest: string[] = [];
  for (const { key } of series) {
    const slot = next.get(key);
    if (slot === undefined || taken.has(slot)) rest.push(key);
    else taken.add(slot);
  }
  for (const key of rest) {
    let slot = 0;
    while (taken.has(slot)) slot += 1;
    taken.add(slot);
    next.set(key, slot);
  }
  return rest.length ? next : slots;
}

/**
 * The series with their colours, which follow them and not their place. A `key`
 * that comes twice is one series.
 */
export function useSeriesColors<Series extends ChartSeries>(
  given: readonly Series[],
): (Series & PaintedSeries)[] {
  const series = given.filter((each, at) => given.findIndex((one) => one.key === each.key) === at);
  const [slots, setSlots] = useState(() => assign(new Map(), series));
  const next = assign(slots, series);
  if (next !== slots) setSlots(next);
  const first = useColor('chart-1');
  const second = useColor('chart-2');
  const third = useColor('chart-3');
  const rest = useColor('text-muted');
  const colors = [first, second, third];
  return series.map((each) => {
    const slot = next.get(each.key)!;
    return { ...each, slot, color: each.color ?? colors[slot] ?? rest };
  });
}
