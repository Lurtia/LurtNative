import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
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
import { springs, timing } from './motion';
import { popupEdge } from './popup-edge';
import { useViewport, ViewportContext } from './windowed';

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
  /**
   * Whether a swipe down and a press on the backdrop close it. Android's back
   * button and a screen reader's escape gesture still ask to. @default true
   */
  dismissible?: boolean;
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
      className={cn(
        'bg-surface-raised shadow-soft-6',
        floating ? cn('rounded-xl', popupEdge) : 'rounded-t-xl dark:border-t dark:border-divider',
      )}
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
  dismissible = true,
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
  const viewport = useViewport();
  const visibility = useSharedValue(1);
  const [swipes, countSwipe] = useReducer((count: number) => count + 1, 0);
  const state = useRef<{
    open: boolean;
    onOpenChange: (open: boolean) => void;
    stage: 'away' | 'coming' | 'there' | 'leaving';
  }>({ open, onOpenChange, stage: 'away' });
  useLayoutEffect(() => {
    state.current.open = open;
    state.current.onOpenChange = onOpenChange;
  });

  const show = useCallback(() => {
    // One that is leaving comes back once it is gone.
    if (state.current.stage === 'leaving') return;
    if (state.current.stage === 'away') {
      state.current.stage = 'coming';
      if (reduced) visibility.set(0);
      sheet.current?.present();
    }
    visibility.set(reduced ? withTiming(1, timing('slow', 'enter')) : 1);
  }, [reduced, visibility]);

  const leave = useCallback(() => {
    state.current.stage = 'leaving';
    sheet.current?.dismiss(springs.close);
  }, []);

  useEffect(() => {
    if (open) {
      show();
      return;
    }
    // One that has yet to come up cannot be dismissed; `started` does it.
    if (state.current.stage !== 'there') return;
    if (!reduced) {
      leave();
      return;
    }
    // Without motion nothing slides: it fades out, then goes.
    visibility.set(withTiming(0, timing('base', 'exit')));
    const timer = setTimeout(leave, durations.base);
    return () => clearTimeout(timer);
    // `swipes`: it comes back when the caller keeps it open after one.
  }, [open, swipes, reduced, visibility, show, leave]);

  // It has left its place. Under reduce motion the sheet is there before it can
  // report a move, so only the change of its index is heard of.
  const started = useCallback(
    (to: number) => {
      if (state.current.stage !== 'coming' || to < 0) return;
      state.current.stage = 'there';
      // Closed before it came up. A frame later, so that it has left its place.
      requestAnimationFrame(() => {
        if (!state.current.open && state.current.stage === 'there') leave();
      });
    },
    [leave],
  );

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
    const asked = state.current.stage === 'leaving';
    state.current.stage = 'away';
    // What comes back starts at the top.
    viewport.reset();
    if (!state.current.open) return;
    // Opened again while it was leaving.
    if (asked) {
      requestAnimationFrame(() => {
        if (state.current.open) show();
      });
    }
    // Closed by a swipe or the backdrop: the caller still thinks it is open.
    else {
      state.current.onOpenChange(false);
      countSwipe();
    }
  }, [show, viewport]);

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
        pressBehavior={dismissible ? 'close' : 'none'}
        accessible={dismissible}
        style={[props.style, { backgroundColor: overlay }]}
      />
    ),
    [overlay, dismissible],
  );
  const background = useCallback(
    (props: BottomSheetBackgroundProps) => <Background {...props} floating={floating} />,
    [floating],
  );

  const fadeStyle = useAnimatedStyle(() => ({ opacity: visibility.value }));
  const margin = window.width >= wide ? (window.width - widest) / 2 : floating ? 12 : 0;
  const room = window.height - insets.top - 48;
  const snapPoints = useMemo(() => {
    if (height === undefined) return undefined;
    // A share of the window: the sheet itself counts from under the status bar.
    const share = /^([\d.]+)%$/.exec(String(height));
    return [share ? Math.min(room, (window.height * Number(share[1])) / 100) : height];
  }, [height, room, window.height]);

  return (
    <BottomSheetModal
      ref={sheet}
      onAnimate={(_from, to) => started(to)}
      onChange={started}
      onDismiss={dismissed}
      // It would take the whole panel as one element for a screen reader.
      accessible={false}
      stackBehavior="push"
      enablePanDownToClose={dismissible}
      // Only a drag down or up moves the sheet, which leaves one to the side to
      // what is on it: a slider, the months of a calendar.
      activeOffsetY={[-10, 10]}
      failOffsetX={[-10, 10]}
      enableDynamicSizing={height === undefined}
      snapPoints={snapPoints}
      maxDynamicContentSize={room}
      animationConfigs={springs.open}
      containerStyle={reduced ? (fadeStyle as object) : undefined}
      style={{ marginHorizontal: margin }}
      // A tall sheet that rises for the keyboard stops under the status bar.
      topInset={insets.top}
      detached={floating}
      bottomInset={floating ? insets.bottom + 12 : 0}
      backdropComponent={backdrop}
      backgroundComponent={background}
      containerComponent={container}
      handleComponent={handle ? Handle : null}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustPan"
    >
      <BottomSheetScrollView
        stickyHeaderIndices={header ? [0] : undefined}
        keyboardShouldPersistTaps="handled"
        onScroll={viewport.onScroll}
        contentContainerStyle={{
          paddingTop: handle ? 0 : 20,
          paddingBottom: floating ? 20 : Math.max(insets.bottom, Platform.OS === 'web' ? 16 : 20),
        }}
      >
        {header ? (
          <View className={cn('bg-surface-raised', contentClassName)}>{header}</View>
        ) : null}
        <View className={contentClassName}>
          <ViewportContext value={viewport}>{children}</ViewportContext>
        </View>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
