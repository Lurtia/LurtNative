import {
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  type ReactNode,
} from 'react';
import { StyleSheet, View } from 'react-native';

type SetPortal = (key: string, node: ReactNode) => void;

const PortalContext = createContext<SetPortal | null>(null);

/**
 * Draws what a `Portal` inside it holds over everything else. Unlike a `Modal`,
 * that keeps the keyboard and the focus where they are.
 */
export function PortalHost({ children }: { children: ReactNode }) {
  const [portals, setPortals] = useState<ReadonlyMap<string, ReactNode>>(new Map());
  const [set] = useState(() => (key: string, node: ReactNode) => {
    setPortals((before) => {
      if (node === null && !before.has(key)) return before;
      const next = new Map(before);
      if (node === null) next.delete(key);
      else next.set(key, node);
      return next;
    });
  });

  return (
    <PortalContext value={set}>
      <View style={styles.host}>
        {children}
        {[...portals].map(([key, node]) => (
          <View key={key} style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {node}
          </View>
        ))}
      </View>
    </PortalContext>
  );
}

/** Draws its children in the nearest host, or in place where there is none. */
export function Portal({ children }: { children: ReactNode }) {
  const set = useContext(PortalContext);
  const key = useId();

  useLayoutEffect(() => {
    set?.(key, children);
  }, [set, key, children]);
  useEffect(() => () => set?.(key, null), [set, key]);

  return set ? null : children;
}

const styles = StyleSheet.create({ host: { flex: 1 } });
