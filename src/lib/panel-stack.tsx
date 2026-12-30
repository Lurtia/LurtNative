// Which bottom panels of a window are open, and which is on top. iOS keeps a
// screen reader inside the one on top by itself (`accessibilityViewIsModal`);
// on Android everything under it has to be told.
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

export interface PanelStack {
  /** Puts a panel on top; the answer takes it off. */
  push: (id: string) => () => void;
  /** The one on top. */
  top: () => string | undefined;
  subscribe: (listener: () => void) => () => void;
}

function createPanelStack(): PanelStack {
  let open: readonly string[] = [];
  const listeners = new Set<() => void>();
  const set = (next: readonly string[]) => {
    open = next;
    listeners.forEach((listener) => listener());
  };
  return {
    push: (id) => {
      set([...open, id]);
      return () => set(open.filter((other) => other !== id));
    },
    top: () => open.at(-1),
    subscribe: (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

const PanelStackContext = createContext<PanelStack | null>(null);

/** The stack of the window around, if it has one. */
export const usePanelStack = () => useContext(PanelStackContext);

const nothing = () => () => {};
const none = () => undefined;

/** The id of the panel on top of `stack`. */
export function useTopPanel(stack: PanelStack | null) {
  const top = stack?.top ?? none;
  return useSyncExternalStore(stack?.subscribe ?? nothing, top, top);
}

/** What the panels come up over. */
function Behind({ children }: { children: ReactNode }) {
  const open = useTopPanel(usePanelStack()) !== undefined;
  const covered = open && Platform.OS === 'android';
  return (
    <View
      testID="behind-panels"
      style={styles.fill}
      collapsable={false}
      importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
    >
      {children}
    </View>
  );
}

/**
 * Where bottom panels come up: over its children, which a screen reader does not
 * reach while one of them is open.
 */
export function PanelHost({ children }: { children: ReactNode }) {
  const [stack] = useState(createPanelStack);
  return (
    <PanelStackContext value={stack}>
      <BottomSheetModalProvider>
        <Behind>{children}</Behind>
      </BottomSheetModalProvider>
    </PanelStackContext>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
