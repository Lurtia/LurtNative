import { useCallback, useState } from 'react';

export interface PresenceEntry<Item> {
  key: string;
  item: Item;
  /** False for one that has left the list and is on its way out. */
  present: boolean;
  /** True for one added after the list was first drawn, until it has come in. */
  fresh: boolean;
}

interface State<Item> {
  items: readonly Item[];
  entries: PresenceEntry<Item>[];
}

function merge<Item>(
  previous: PresenceEntry<Item>[],
  items: readonly Item[],
  keyOf: (item: Item, index: number) => string,
) {
  const before = new Map(previous.map((entry) => [entry.key, entry]));
  const entries: PresenceEntry<Item>[] = items.map((item, index) => {
    const key = keyOf(item, index);
    const old = before.get(key);
    return { key, item, present: true, fresh: old ? old.present && old.fresh : true };
  });
  const keys = new Set(entries.map((entry) => entry.key));
  // What left stays after the neighbour it followed.
  previous.forEach((entry, index) => {
    if (keys.has(entry.key)) return;
    const neighbour = previous[index - 1];
    const at = neighbour ? entries.findIndex((other) => other.key === neighbour.key) + 1 : 0;
    entries.splice(at, 0, { ...entry, present: false, fresh: false });
    keys.add(entry.key);
  });
  return entries;
}

/**
 * The items of a list, together with those just removed from it, so that they can
 * animate out before they go. `items` has to keep its identity while it does not
 * change: a prop, or a memo.
 */
export function usePresenceList<Item>(
  items: readonly Item[],
  keyOf: (item: Item, index: number) => string,
) {
  const [state, setState] = useState<State<Item>>(() => ({
    items,
    entries: items.map((item, index) => ({
      key: keyOf(item, index),
      item,
      present: true,
      fresh: false,
    })),
  }));
  if (state.items !== items) setState({ items, entries: merge(state.entries, items, keyOf) });

  /** It has animated out: forget it. */
  const exited = useCallback((key: string) => {
    setState((current) => ({
      ...current,
      entries: current.entries.filter((entry) => entry.present || entry.key !== key),
    }));
  }, []);
  /** It has animated in: it does not do so again when it is drawn again. */
  const entered = useCallback((key: string) => {
    setState((current) => ({
      ...current,
      entries: current.entries.map((entry) =>
        entry.key === key && entry.fresh ? { ...entry, fresh: false } : entry,
      ),
    }));
  }, []);

  return { entries: state.entries, exited, entered };
}
