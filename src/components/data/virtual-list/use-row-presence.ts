import { useCallback, useEffect, useRef, useState } from 'react';

export interface Row<Item> {
  key: string;
  item: Item;
  /** Its place among the items; one that has left keeps its last. */
  index: number;
  /** It has just been added: it grows in if it is drawn now. */
  fresh: boolean;
  /** It was removed and is on its way out. */
  leaving: boolean;
}

/** More changes at once than this are not told apart: the list is another one. */
const most = 12;
/** For how long a change can still be seen. */
const lasts = 500;

interface State<Item> {
  items: readonly Item[];
  rows: Row<Item>[];
  /** Grows with each change that is seen to move. */
  round: number;
  /** The last change was one of order. */
  reordered: boolean;
  /** Another list altogether, which waits for this one to fade out. */
  next?: readonly Item[] | undefined;
}

function rowsOf<Item>(items: readonly Item[], keyOf: (item: Item, index: number) => string) {
  return items.map((item, index) => ({
    key: keyOf(item, index),
    item,
    index,
    fresh: false,
    leaving: false,
  }));
}

/** At how many places the rows that stay no longer follow one another as they did. */
function breaks(before: readonly { key: string }[], after: readonly { key: string }[]) {
  const places = new Map(before.map((row, at) => [row.key, at]));
  return after.filter(
    (row, at) => at > 0 && places.get(row.key) !== places.get(after[at - 1]!.key)! + 1,
  ).length;
}

/** Whether every row is still there, together and in order, with others only around them. */
function grewAround(before: readonly { key: string }[], after: readonly { key: string }[]) {
  const from = after.findIndex((row) => row.key === before[0]?.key);
  return from >= 0 && before.every((row, at) => after[from + at]?.key === row.key);
}

/**
 * The rows of a long list, with those just added marked and those just removed
 * kept for as long as their animation takes. Unlike `usePresenceList`, it does
 * not wait to be told: most rows of a long list are never drawn.
 */
export function useRowPresence<Item>(
  items: readonly Item[],
  keyOf: (item: Item, index: number) => string,
) {
  const [state, setState] = useState<State<Item>>(() => ({
    items,
    rows: rowsOf(items, keyOf),
    round: 0,
    reordered: false,
  }));

  if (state.next && state.items === items) {
    // Back to what is shown before it was gone.
    setState({ ...state, next: undefined });
  } else if (state.items !== items && state.next !== items) {
    const next = rowsOf(items, keyOf);
    const present = state.rows.filter((row) => !row.leaving);
    const before = new Map(present.map((row) => [row.key, row]));
    const keys = new Set(next.map((row) => row.key));
    const added = next.filter((row) => !before.has(row.key)).length;
    const removed = present.filter((row) => !keys.has(row.key)).length;
    // A new order of many rows, such as a sort, leaves as little to follow as new rows do.
    const shuffled = () =>
      breaks(
        present.filter((row) => keys.has(row.key)),
        next.filter((row) => before.has(row.key)),
      );
    // A page more, as of an endless list, leaves what is read where it was.
    const paged = before.size > 0 && grewAround(present, next);
    const replaced = before.size > 0 && !paged && (added + removed > most || shuffled() > most);
    const reordered = !added && !removed && next.some((row, at) => present[at]?.key !== row.key);

    if (replaced) {
      setState({ ...state, next: items });
    } else {
      for (const row of next) row.fresh = before.get(row.key)?.fresh ?? !before.has(row.key);
      if (paged && added > most) {
        // Only those next to what was there grow in: the rest are out of sight,
        // and as many rows of no height would all be drawn at once.
        const first = next.findIndex((row) => row.key === present[0]!.key);
        const end = first + present.length;
        next.forEach((row, at) => {
          if (at < first - most || at >= end + most) row.fresh = false;
        });
      }
      // What left stays after the neighbour it followed.
      state.rows.forEach((row, at) => {
        if (keys.has(row.key)) return;
        const neighbour = state.rows[at - 1];
        const to = neighbour ? next.findIndex((other) => other.key === neighbour.key) + 1 : 0;
        next.splice(to, 0, { ...row, fresh: false, leaving: true });
        keys.add(row.key);
      });
      const moved = added > 0 || removed > 0 || reordered;
      setState({
        items,
        rows: next,
        round: moved ? state.round + 1 : state.round,
        reordered: moved ? reordered : state.reordered,
      });
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (state.round === 0) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setState((current) => ({
        ...current,
        reordered: false,
        rows: current.rows
          .filter((row) => !row.leaving)
          .map((row) => (row.fresh ? { ...row, fresh: false } : row)),
      }));
    }, lasts);
  }, [state.round]);

  /** It has shrunk away: forget it at once. */
  const exited = useCallback((key: string) => {
    setState((current) => ({
      ...current,
      rows: current.rows.filter((row) => !row.leaving || row.key !== key),
    }));
  }, []);

  /** The old list is out of sight: the one that waited takes its place. */
  const swap = () => {
    setState((current) =>
      current.next
        ? {
            items: current.next,
            rows: rowsOf(current.next, keyOf),
            round: current.round,
            reordered: false,
          }
        : current,
    );
  };

  return {
    rows: state.rows,
    reordered: state.reordered,
    swapping: state.next !== undefined,
    exited,
    swap,
  };
}
