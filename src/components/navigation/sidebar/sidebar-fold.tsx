import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { cn } from '../../../lib/cn';
import { AnimatedView } from '../../../lib/animated';
import { moveTransition } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';

/** How far down the nav the surrounding box starts, once that is known. */
export const OffsetContext = createContext<number | undefined>(0);

/**
 * A box whose height opens and closes, so that what is below it moves along
 * instead of jumping. It also says where it is, for the sliding pill.
 */
export function Fold({
  open,
  appear = false,
  onClosed,
  children,
}: {
  open: boolean;
  /** Grows in when it mounts open. */
  appear?: boolean;
  /** Called once it has folded away. */
  onClosed?: () => void;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const parent = useContext(OffsetContext);
  const [y, setY] = useState<number>();
  const [height, setHeight] = useState<number>();
  const [entered, setEntered] = useState(!appear);
  const measured = height !== undefined;
  const shown = open && entered;
  useEffect(() => {
    if (!measured || entered) return;
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [measured, entered]);

  // At rest an open box has no height of its own, so that what changes inside
  // it moves what is below in the same frame. To open or close, it first takes
  // the height it has as a number, then eases to the other one.
  const [was, setWas] = useState(shown);
  const [phase, setPhase] = useState<'rest' | 'ready' | 'moving'>('rest');
  if (was !== shown) {
    setWas(shown);
    setPhase(phase === 'moving' ? 'moving' : 'ready');
  }

  useEffect(() => {
    if (phase === 'ready') {
      const frame = requestAnimationFrame(() => setPhase('moving'));
      return () => cancelAnimationFrame(frame);
    }
    if (phase === 'moving') {
      const timer = setTimeout(() => setPhase('rest'), durations.base);
      return () => clearTimeout(timer);
    }
  }, [phase, was]);

  const free = phase === 'rest' && shown;
  // Where it is, or on its way to.
  const out = phase === 'ready' ? !shown : shown;

  const closed = useRef(onClosed);
  useEffect(() => {
    closed.current = onClosed;
  });
  useEffect(() => {
    if (open) return;
    // A frame more than the fold takes.
    const timer = setTimeout(() => closed.current?.(), durations.base + 50);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <AnimatedView
      className="overflow-hidden"
      onLayout={(event) => setY(event.nativeEvent.layout.y)}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      style={[
        { height: free ? undefined : out ? height : 0, opacity: out ? 1 : 0 },
        {
          ...moveTransition(['height', 'opacity'], 'base', false),
          // The height jumps under reduced motion; the fade stays.
          transitionDuration:
            phase === 'moving' ? [reduced ? 0 : durations.base, durations.base] : 0,
        } as object,
      ]}
    >
      {/*
        Out of the flow while the box has a height of its own, or that height would
        limit what it measures: in a closed box it has to find its full one.
      */}
      <View
        className={cn(!free && 'absolute inset-x-0 top-0')}
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      >
        <OffsetContext value={parent === undefined || y === undefined ? undefined : parent + y}>
          {children}
        </OffsetContext>
      </View>
    </AnimatedView>
  );
}

interface Seen {
  keys: string;
  nodes: ReactElement[];
  leaving: { node: ReactElement; index: number }[];
  /** What mounts after the first change is new, and grows in. */
  changed: boolean;
}

const keysOf = (nodes: ReactElement[]) => nodes.map((node) => node.key).join('\n');

/** Keyed children, each growing in when added and folding away when removed. */
export function Entries({ children }: { children: ReactNode }) {
  const now = Children.toArray(children).filter(isValidElement);
  const keys = keysOf(now);
  const [seen, setSeen] = useState<Seen>({ keys, nodes: now, leaving: [], changed: false });

  if (seen.keys !== keys) {
    const present = new Set(now.map((node) => node.key));
    setSeen({
      keys,
      nodes: now,
      changed: true,
      leaving: [
        ...seen.leaving.filter(({ node }) => !present.has(node.key)),
        ...seen.nodes
          .map((node, index) => ({ node, index }))
          .filter(({ node }) => !present.has(node.key)),
      ],
    });
  }

  const present = new Set(now.map((node) => node.key));
  const entries = now.map((node) => ({ node, present: true }));
  for (const { node, index } of [...seen.leaving].sort((a, b) => a.index - b.index)) {
    if (!present.has(node.key)) entries.splice(index, 0, { node, present: false });
  }

  return entries.map((entry) => (
    <Fold
      key={entry.node.key}
      open={entry.present}
      appear={seen.changed}
      onClosed={() =>
        setSeen((last) => ({
          ...last,
          leaving: last.leaving.filter(({ node }) => node.key !== entry.node.key),
        }))
      }
    >
      {entry.node}
    </Fold>
  ));
}
