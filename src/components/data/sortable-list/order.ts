// The arithmetic of a sortable list: which order to show and where each row
// stands. The functions marked as worklets run on the UI thread during a drag.

/**
 * The values of the items in the order to show them: `order` for those it names,
 * and each it does not name after the item it follows in `present`.
 */
export function reconcile(order: readonly string[], present: readonly string[]): string[] {
  const here = new Set(present);
  const result = order.filter((value) => here.has(value));
  const placed = new Set(result);
  present.forEach((value, index) => {
    if (placed.has(value)) return;
    const before = present[index - 1];
    result.splice(before === undefined ? 0 : result.indexOf(before) + 1, 0, value);
    placed.add(value);
  });
  return result;
}

/** A copy with the item at `from` moved to `to`. */
export function move<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items];
  const [item] = result.splice(from, 1);
  if (item !== undefined) result.splice(to, 0, item);
  return result;
}

/** How far down the row of `key` starts, or -1 if it is not among them. */
export function topOf(
  order: readonly string[],
  heights: Record<string, number>,
  key: string,
  gap: number,
) {
  'worklet';
  let top = 0;
  for (const other of order) {
    if (other === key) return top;
    top += (heights[other] ?? 0) + gap;
  }
  return -1;
}

/**
 * The order once the row of `key` is drawn at `top`: it changes places with a
 * neighbour when its edge passes that neighbour's middle. The same array when
 * nothing changes.
 */
export function orderAt(
  order: string[],
  heights: Record<string, number>,
  key: string,
  top: number,
  gap: number,
) {
  'worklet';
  const next = [...order];
  let index = next.indexOf(key);
  if (index < 0) return order;
  const from = index;
  const height = heights[key] ?? 0;
  while (index < next.length - 1) {
    const below = next[index + 1]!;
    if (top + height <= topOf(next, heights, below, gap) + (heights[below] ?? 0) / 2) break;
    next[index] = below;
    next[++index] = key;
  }
  while (index > 0) {
    const above = next[index - 1]!;
    if (top >= topOf(next, heights, above, gap) + (heights[above] ?? 0) / 2) break;
    next[index] = above;
    next[--index] = key;
  }
  return index === from ? order : next;
}
