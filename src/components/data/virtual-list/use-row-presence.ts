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
  /** Grows when the whole list was replaced. */
  replaced: number;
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
    replaced: 0,
  }));

  if (state.items !== items) {
    const next = rowsOf(items, keyOf);
    const present = state.rows.filter((row) => !row.leaving);
    const before = new Map(present.map((row) => [row.key, row]));
    const keys = new Set(next.map((row) => row.key));
    const added = next.filter((row) => !before.has(row.key)).length;
    const removed = present.filter((row) => !keys.has(row.key)).length;
    const replaced = before.size > 0 && added + removed > most;
    const reordered = !added && !removed && next.some((row, at) => present[at]?.key !== row.key);

    if (!replaced) {
      for (const row of next) row.fresh = before.get(row.key)?.fresh ?? !before.has(row.key);
      // What left stays after the neighbour it followed.
      state.rows.forEach((row, at) => {
        if (keys.has(row.key)) return;
        const neighbour = state.rows[at - 1];
        const to = neighbour ? next.findIndex((other) => other.key === neighbour.key) + 1 : 0;
        next.splice(to, 0, { ...row, fresh: false, leaving: true });
        keys.add(row.key);
      });
    }
    const moved = !replaced && (added > 0 || removed > 0 || reordered);
    setState({
      items,
      rows: next,
      round: moved ? state.round + 1 : state.round,
      reordered: moved ? reordered : state.reordered,
      replaced: replaced ? state.replaced + 1 : state.replaced,
    });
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

  return { rows: state.rows, replaced: state.replaced, reordered: state.reordered, exited };
}
