import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaListener, SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';

import { ToastProvider, type ToastProviderProps } from '../../feedback/toast';

export interface LurtProviderProps {
  children: ReactNode;
  /** Props of the `ToastProvider` inside. */
  toast?: Omit<ToastProviderProps, 'children'>;
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/**
 * Everything the components need around them, in one: gestures, safe area,
 * toasts and bottom sheets. Put it once, around the whole app.
 */
export function LurtProvider({ children, toast }: LurtProviderProps) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        {/* Keeps the `*-safe` classes of Uniwind up to date. */}
        <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
          <ToastProvider {...toast}>
            <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
          </ToastProvider>
        </SafeAreaListener>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
