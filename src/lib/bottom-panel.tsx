import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  useBottomSheetTimingConfigs,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { durations } from '../theme/tokens';
import { useColor } from '../theme/use-theme';
import { cn } from './cn';
import { bezier, timing } from './motion';

/** From this width the sheet keeps to the middle instead of spanning the screen. */
const wide = 640;
const widest = 560;

export interface BottomPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 12px away from the edges, with all corners rounded. */
  floating?: boolean;
  /** The grip at the top. */
  handle?: boolean;
  /** A height of its own, such as `'85%'`, in place of the height of the content. */
  height?: string | number;
  /** Stays at the top while the rest scrolls. */
  header?: ReactNode;
  contentClassName?: string;
  children: ReactNode;
}

function Background({ style, floating }: BottomSheetBackgroundProps & { floating: boolean }) {
  return (
    <View
      style={style}
      className={cn('bg-surface-raised shadow-soft-6', floating ? 'rounded-xl' : 'rounded-t-xl')}
    />
  );
}

function Handle() {
  return (
    <View className="items-center pt-3 pb-3" aria-hidden>
      <View className="h-1 w-10 rounded-full bg-neutral-soft" />
    </View>
  );
}

/**
 * The sheet from the bottom edge that Sheet and Select share: a swipe, a press
 * on the backdrop and Android's back button close it, it rides above the
 * keyboard, and on a wide screen it keeps to the middle.
 */
export function BottomPanel({
  open,
  onOpenChange,
  floating = false,
  handle = true,
  height,
  header,
  contentClassName,
  children,
}: BottomPanelProps) {
  const sheet = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const overlay = useColor('overlay');
  const reduced = useReducedMotion();
  const visibility = useSharedValue(1);
  const state = useRef({ open, shown: false, onOpenChange });
  useLayoutEffect(() => {
    state.current.open = open;
    state.current.onOpenChange = onOpenChange;
  });

  const enter = useBottomSheetTimingConfigs({
    duration: durations.slow,
    easing: bezier('emphasized'),
  });

  useEffect(() => {
    if (open) {
      state.current.shown = true;
      sheet.current?.present();
      if (reduced) {
        visibility.value = 0;
        visibility.value = withTiming(1, timing('slow', 'enter'));
      }
      return;
    }
    if (!state.current.shown) return;
    const dismiss = () =>
      sheet.current?.dismiss({ duration: durations.base, easing: bezier('exit') });
    if (!reduced) {
      dismiss();
      return;
    }
    // Without motion nothing slides: it fades out, then goes.
    visibility.value = withTiming(0, timing('base', 'exit'));
    const timer = setTimeout(dismiss, durations.base);
    return () => clearTimeout(timer);
  }, [open, reduced, visibility]);

  useEffect(() => {
    // The browser has no back button to listen to.
    if (!open || Platform.OS === 'web') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      state.current.onOpenChange(false);
      return true;
    });
    return () => back.remove();
  }, [open]);

  const dismissed = useCallback(() => {
    state.current.shown = false;
    // Closed by a swipe or the backdrop: the caller still thinks it is open.
    if (state.current.open) state.current.onOpenChange(false);
  }, []);

  // Around the whole sheet: what is behind it is out of a screen reader's reach,
  // and its escape gesture closes it.
  const container = useCallback(
    ({ children: sheetBody }: { children?: ReactNode }) => (
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
        accessibilityViewIsModal
        onAccessibilityEscape={() => state.current.onOpenChange(false)}
      >
        {sheetBody}
      </View>
    ),
    [],
  );

  const backdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={1}
        accessibilityLabel="Close"
        style={[props.style, { backgroundColor: overlay }]}
      />
    ),
    [overlay],
  );
  const background = useCallback(
    (props: BottomSheetBackgroundProps) => <Background {...props} floating={floating} />,
    [floating],
  );

  const fadeStyle = useAnimatedStyle(() => ({ opacity: visibility.value }));
  const margin = window.width >= wide ? (window.width - widest) / 2 : floating ? 12 : 0;
  const room = window.height - insets.top - 48;
  const snapPoints = useMemo(() => (height === undefined ? undefined : [height]), [height]);

  return (
    <BottomSheetModal
      ref={sheet}
      onDismiss={dismissed}
      // It would take the whole panel as one element for a screen reader.
      accessible={false}
      stackBehavior="push"
      enablePanDownToClose
      enableDynamicSizing={height === undefined}
      snapPoints={snapPoints}
      maxDynamicContentSize={room}
      animationConfigs={enter}
      containerStyle={reduced ? (fadeStyle as object) : undefined}
      style={{ marginHorizontal: margin }}
      detached={floating}
      bottomInset={floating ? insets.bottom + 12 : 0}
      backdropComponent={backdrop}
      backgroundComponent={background}
      containerComponent={container}
      handleComponent={handle ? Handle : null}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
    >
      <BottomSheetScrollView
        stickyHeaderIndices={header ? [0] : undefined}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: handle ? 0 : 20,
          paddingBottom: floating ? 20 : Math.max(insets.bottom, Platform.OS === 'web' ? 16 : 20),
        }}
      >
        {header ? (
          <View className={cn('bg-surface-raised', contentClassName)}>{header}</View>
        ) : null}
        <View className={contentClassName}>{children}</View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
