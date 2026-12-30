import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LayoutAnimationConfig, useSharedValue, withTiming } from 'react-native-reanimated';

import { timing, type Duration, type Ease } from '../../../lib/motion';
import { PortalHost } from '../../../lib/portal';
import { durations } from '../../../theme/tokens';
import { WindowToasts } from '../../feedback/toast/toast-stack';

/** True while `open`, and after that for as long as it takes to leave. */
export function useLingering(open: boolean, exit: number) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open || !mounted) return;
    const timer = setTimeout(() => setMounted(false), exit);
    return () => clearTimeout(timer);
  }, [open, mounted, exit]);
  return open || mounted;
}

/**
 * Runs from 0 to 1 as something opens and back as it closes, to drive its
 * backdrop and its panel. It starts once the thing has been drawn shut, so that
 * it has somewhere to come from.
 */
export function useOpenProgress(
  open: boolean,
  enter: Duration = 'base',
  exit: Duration = 'quick',
  ease: Ease = 'emphasized',
) {
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!open) {
      progress.value = withTiming(0, timing(exit, 'exit'));
      return;
    }
    const frame = requestAnimationFrame(() => {
      progress.value = withTiming(1, timing(enter, ease));
    });
    return () => cancelAnimationFrame(frame);
  }, [open, enter, exit, ease, progress]);
  return progress;
}

export interface OverlayModalProps {
  open: boolean;
  /** Android's back button, and the escape gesture of a screen reader. */
  onRequestClose: () => void;
  /** How long it takes to leave. @default 'quick' */
  exit?: Duration;
  children: ReactNode;
}

/**
 * The window that dialogs, drawers and anchored popups are drawn in: above
 * everything, and the only thing a screen reader reaches. It draws nothing of
 * its own but the toasts, which it would cover, and animates nothing; what is
 * inside does. Sheets and gestures work inside it as outside.
 */
export function OverlayModal({
  open,
  onRequestClose,
  exit = 'quick',
  children,
}: OverlayModalProps) {
  const mounted = useLingering(open, durations[exit]);
  const [onScreen, setOnScreen] = useState(false);
  if (!mounted && onScreen) setOnScreen(false);
  if (!mounted) return null;
  return (
    <Modal
      visible
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={[
        'portrait',
        'portrait-upside-down',
        'landscape-left',
        'landscape-right',
      ]}
      onRequestClose={onRequestClose}
      onShow={() => setOnScreen(true)}
    >
      <GestureHandlerRootView style={styles.fill}>
        {/* It has left by the time it is taken away: nothing in it leaves once more. */}
        <LayoutAnimationConfig skipExiting>
          <View
            testID="overlay"
            style={styles.fill}
            // On its way out it takes no more presses: they would act twice.
            pointerEvents={open ? 'box-none' : 'none'}
            accessibilityViewIsModal
            onAccessibilityEscape={onRequestClose}
          >
            {/* For a list that is typed to: the host of the app is behind this window. */}
            <PortalHost>
              <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
            </PortalHost>
            <WindowToasts open={open && onScreen} />
          </View>
        </LayoutAnimationConfig>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
