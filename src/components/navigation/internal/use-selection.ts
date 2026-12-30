import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { I18nManager, type LayoutChangeEvent } from 'react-native';

interface Member {
  key: string;
  disabled: boolean;
}

interface Place {
  x: number;
  y: number;
}

/** In reading order; those not measured yet stay as they joined. */
function inOrder(keys: string[], places: Map<string, Place>) {
  const side = I18nManager.isRTL ? -1 : 1;
  return [...keys].sort((a, b) => {
    const one = places.get(a);
    const other = places.get(b);
    return one && other ? one.y - other.y || side * (one.x - other.x) : 0;
  });
}

/**
 * Keeps the selection of a row on an item that is there. Each item joins while
 * it is mounted and reports where it is. When the selected one is removed, the
 * selection moves to the one before it, else to the one after it, past disabled
 * ones, and `select` is told, whether the value is the caller's or not.
 *
 * `current` is what the indicator should follow: the value, or nothing once no
 * item turns out to have it.
 */
export function useSelection(value: string | null | undefined, select: (value: string) => void) {
  const members = useRef(new Set<Member>());
  const places = useRef(new Map<string, Place>());
  /** The value, as long as an item has had it. */
  const held = useRef<string | null>(null);
  /** The items there were the last time. */
  const before = useRef<string[]>([]);
  /** The move that is waiting for the next frame, and the value it leaves. */
  const moving = useRef<{ from: string; frame: number } | null>(null);
  const latest = useRef(value);
  /** A value that no item has. */
  const [absent, setAbsent] = useState<string | null>(null);
  // An item may come or go without the row rendering again.
  const [changes, setChanges] = useState(0);

  const join = useCallback((key: string, disabled: boolean) => {
    const member = { key, disabled };
    members.current.add(member);
    setChanges((count) => count + 1);
    return () => {
      members.current.delete(member);
      setChanges((count) => count + 1);
    };
  }, []);

  const place = useCallback((key: string, event: LayoutChangeEvent) => {
    const { x, y } = event.nativeEvent.layout;
    places.current.set(key, { x, y });
  }, []);

  // Runs after the items' own effects, so the list is up to date.
  useLayoutEffect(() => {
    const now = [...members.current];
    const keys = now.map((member) => member.key);
    const wanted = value ?? null;
    const missing = wanted !== null && !keys.includes(wanted) ? wanted : null;

    if (missing === null) held.current = wanted;
    else if (held.current !== missing) held.current = null;
    // With no items at all the row is being refilled: wait to see what comes.
    else if (keys.length > 0) {
      held.current = null;
      const order = inOrder(before.current, places.current);
      const at = order.indexOf(missing);
      const free = new Set(now.filter((member) => !member.disabled).map((member) => member.key));
      const next =
        [...order.slice(0, at).reverse(), ...order.slice(at + 1)].find((key) => free.has(key)) ??
        keys.find((key) => free.has(key));
      if (next !== undefined) {
        // A frame later, so that the removal is on screen by the time the
        // selection moves: drawn together, the move could be over unseen.
        const frame = requestAnimationFrame(() => {
          moving.current = null;
          // The caller may have chosen something else in the meantime, or the
          // item may be back.
          const back = [...members.current].some((member) => member.key === missing);
          if (latest.current !== missing || back) return;
          select(next);
          setAbsent(missing);
        });
        moving.current = { from: missing, frame };
      }
    }

    latest.current = value;
    if (keys.length > 0) before.current = keys;
    // While a move waits, the indicator stays where it is, to travel from there.
    if (absent !== missing && (missing === null || moving.current?.from !== missing)) {
      setAbsent(missing);
    }
  }, [value, changes, absent, select]);

  useEffect(
    () => () => {
      if (moving.current) cancelAnimationFrame(moving.current.frame);
    },
    [],
  );

  const current = value === absent ? null : value;
  return { current, join, place };
}
