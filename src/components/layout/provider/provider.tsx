import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaListener, SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';

import { PortalHost } from '../../../lib/portal';
import { ToastProvider, type ToastProviderProps } from '../../feedback/toast';
import { SheetOnPhonesProvider } from '../../overlays/sheet/sheet-on-phones';

export interface LurtProviderProps {
  children: ReactNode;
  /** Props of the `ToastProvider` inside. */
  toast?: Omit<ToastProviderProps, 'children'>;
  /**
   * Every select comes up as a sheet from the bottom edge on a phone, instead of
   * opening under its field. @default false
   */
  sheetOnPhones?: boolean;
}

const styles = StyleSheet.create({ root: { flex: 1 } });

/**
 * Everything the components need around them, in one: gestures, safe area,
 * toasts, bottom sheets and app-wide settings. Put it once, around the whole app.
 */
export function LurtProvider({ children, toast, sheetOnPhones = false }: LurtProviderProps) {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        {/* Keeps the `*-safe` classes of Uniwind up to date. */}
        <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
          <SheetOnPhonesProvider enabled={sheetOnPhones}>
            <ToastProvider {...toast}>
              {/* Over the sheets, for a list that is typed to. */}
              <PortalHost>
                <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
              </PortalHost>
            </ToastProvider>
          </SheetOnPhonesProvider>
        </SafeAreaListener>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
