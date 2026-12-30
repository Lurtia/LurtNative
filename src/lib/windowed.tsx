// A list of hundreds of rows draws only those near what is in view. The scroll
// view around it says where that is; without one that does, every row is drawn.

import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

/** Rows in a block, which is drawn or left out as one. */
const perBlock = 20;
/** Of a row not yet drawn. */
const rowHeight = 48;
/** Drawn on either side of what is in view, to meet a scroll that runs ahead. */
const beyond = 600;
/** The list is looked at again once it has been scrolled this far. */
const step = 200;

function createViewport() {
  let offset = 0;
  let height: number | undefined;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());
  return {
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset = event.nativeEvent.contentOffset.y;
      tell();
    },
    onLayout: (event: LayoutChangeEvent) => {
      height = event.nativeEvent.layout.height;
      tell();
    },
    /** For a scroll view that starts over. */
    reset: () => {
      offset = 0;
      tell();
    },
    at: () => `${Math.floor(offset / step) * step}:${height ?? ''}`,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Viewport = ReturnType<typeof createViewport>;

export const ViewportContext = createContext<Viewport | null>(null);

/** Hand `onScroll` and `onLayout` to a scroll view, and the whole to `ViewportContext`. */
export function useViewport() {
  const [viewport] = useState(createViewport);
  return viewport;
}

const alone = () => () => {};
const nowhere = () => '';

/**
 * The rows of one long list, split into blocks, of which only those near what is
 * in view are drawn: the rest keep their room. Give it every part of the list in
 * order, such as its groups, and draw each with `rows`.
 */
export function useWindowed<Item>(
  parts: readonly (readonly Item[])[],
  key: (item: Item) => string,
) {
  const viewport = useContext(ViewportContext);
  const window = useWindowDimensions();
  const at = useSyncExternalStore(viewport?.subscribe ?? alone, viewport?.at ?? nowhere);
  const [measured, setMeasured] = useState<Record<string, number>>({});

  const blocks = parts.map((part) =>
    Array.from({ length: Math.ceil(part.length / perBlock) }, (_, index) => {
      const items = part.slice(index * perBlock, (index + 1) * perBlock);
      const name = `${key(items[0]!)} ${items.length}`;
      return { name, items, height: measured[name] ?? items.length * rowHeight };
    }),
  );
  const [offset, height] = at.split(':');
  const view = Number(height) || window.height;
  const total = blocks.flat().reduce((sum, block) => sum + block.height, 0);
  // A list that got shorter is not scrolled as far as it was.
  const from = Math.max(0, Math.min(Number(offset), total - view)) - beyond;
  const to = from + view + step + beyond * 2;

  // Where each block starts.
  const tops = new Map<string, number>();
  blocks.flat().reduce((top, block) => {
    tops.set(block.name, top);
    return top + block.height;
  }, 0);
  const drawn = blocks.map((part) =>
    part.map((block) => {
      const top = tops.get(block.name)!;
      const near = !viewport || (top + block.height > from && top < to);
      return { ...block, near };
    }),
  );

  return (part: number, row: (item: Item) => ReactNode) =>
    drawn[part]!.map((block) =>
      block.near ? (
        <View
          key={block.name}
          className="gap-1"
          onLayout={(event) => {
            const next = event.nativeEvent.layout.height;
            setMeasured((before) =>
              before[block.name] === next ? before : { ...before, [block.name]: next },
            );
          }}
        >
          {block.items.map(row)}
        </View>
      ) : (
        <View key={block.name} style={{ height: block.height }} />
      ),
    );
}
