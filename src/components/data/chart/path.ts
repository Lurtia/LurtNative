// The shapes of a line and its area, and how one turns into another. The
// drawing functions are worklets: a line moves on the UI thread.

export interface PathPoint {
  /** Follows the point when the data changes. */
  key: string;
  x: number;
  y: number;
  /** A gap comes before it: the line starts again. */
  move: boolean;
}

/** Where a point comes from, or goes to: the nearest one that is in both. */
function neighbour(
  points: readonly PathPoint[],
  index: number,
  other: ReadonlyMap<string, PathPoint>,
) {
  for (let at = index - 1; at >= 0; at -= 1) {
    const found = other.get(points[at]!.key);
    if (found) return found;
  }
  for (let at = index + 1; at < points.length; at += 1) {
    const found = other.get(points[at]!.key);
    if (found) return found;
  }
  return undefined;
}

/** Each point of either shape, where it starts and where it ends. */
export function pair(from: readonly PathPoint[], to: readonly PathPoint[], baseline: number) {
  const was = new Map(from.map((point) => [point.key, point]));
  const will = new Map(to.map((point) => [point.key, point]));
  const pairs = to.map((point, index) => {
    const start = was.get(point.key) ?? neighbour(to, index, was) ?? { ...point, y: baseline };
    return { from: { ...point, x: start.x, y: start.y }, to: point };
  });
  // Those that go fold onto what stays, from their own place in the line.
  from.forEach((point, index) => {
    if (will.has(point.key)) return;
    const target = neighbour(from, index, will) ?? { ...point, y: baseline };
    const after = from[index - 1]?.key;
    const place = pairs.findIndex((each) => each.to.key === after) + 1;
    pairs.splice(place, 0, { from: point, to: { ...point, x: target.x, y: target.y } });
  });
  return pairs;
}

/** The points part of the way from one shape to the other. */
export function between(
  from: readonly PathPoint[],
  to: readonly PathPoint[],
  progress: number,
): PathPoint[] {
  'worklet';
  return to.map((point, index) => {
    const start = from[index] ?? point;
    return {
      key: point.key,
      move: point.move,
      x: start.x + (point.x - start.x) * progress,
      y: start.y + (point.y - start.y) * progress,
    };
  });
}

/** The line through the points, or, with a `baseline`, the area down to it. */
export function path(points: readonly PathPoint[], baseline?: number): string {
  'worklet';
  let d = '';
  let start = 0;
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index]!;
    const first = index === start;
    d += `${first ? (baseline === undefined ? 'M' : `M ${point.x} ${baseline} L`) : ' L'} ${point.x} ${point.y}`;
    const next = points[index + 1];
    if (next && !next.move) continue;
    if (baseline !== undefined) d += ` L ${point.x} ${baseline} Z`;
    d += next ? ' ' : '';
    start = index + 1;
  }
  return d;
}
