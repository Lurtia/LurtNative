import {
  ANIMATION_SOURCE,
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  KEYBOARD_STATUS,
  useBottomSheetInternal,
  useGestureEventsHandlersDefault,
  type BottomSheetBackdropProps,
  type BottomSheetBackgroundProps,
  type GestureEventsHandlersHookType,
} from '@gorhom/bottom-sheet';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  BackHandler,
  Dimensions,
  Keyboard,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { durations } from '../theme/tokens';
import { useColor } from '../theme/use-theme';
import { cn } from './cn';
import { springs, timing } from './motion';
import { usePanelStack, useTopPanel, type PanelStack } from './panel-stack';
import { popupEdge } from './popup-edge';
import { useCarried } from './carried';
import { useViewport, ViewportContext } from './windowed';

/** From this width the sheet keeps to the middle instead of spanning the screen. */
const wide = 640;
const widest = 560;

/**
 * For content that is growing or shrinking in an open sheet, a step at a time:
 * it is animated already, and the sheet keeps to each step. A spring would start
 * anew at each and trail behind, leaving the end of the content off the screen.
 */
const inStep = { duration: 0 };

/** How tall the area is that the sheet comes up in. */
const AreaContext = createContext<number | undefined>(undefined);

/**
 * Keeps the sheet to the area that is left of its insets. It works that out only
 * as the area changes height, and after a rotation the new insets arrive later:
 * the sheet would sit too low, or end short of the bottom with its footer cut off.
 */
function FitInsets({ top, bottom }: { top: number; bottom: number }) {
  const area = useContext(AreaContext);
  const layout = useBottomSheetInternal(true)?.animatedLayoutState;
  useEffect(() => {
    if (area === undefined) return;
    layout?.modify((state) => {
      'worklet';
      state.containerHeight = area - top - bottom;
      return state;
    });
  }, [area, top, bottom, layout]);
  return null;
}

/**
 * Keeps the sheet right about the keyboard after a rotation. It measures the
 * keyboard from the height the screen had as it mounted, and would take it for
 * one taller than the screen, lifting the content out of sight. And Android
 * takes the focus off a field as the screen turns but leaves the keyboard up,
 * which the sheet does not heed with no field focused: it would stay under it.
 * Nor does it always move to where its new height and the keyboard put it, when
 * the one is known after the other: it could end off the screen.
 */
function FitKeyboard() {
  const internal = useBottomSheetInternal(true);
  const keyboard = internal?.animatedKeyboardState;
  const detents = internal?.animatedDetentsState;
  const move = internal?.animateToPosition;
  const [taken, setTaken] = useState<number>();
  const [turned, setTurned] = useState(false);

  // Where it belongs above the keyboard, which it is sent to as that changes.
  useAnimatedReaction(
    () => {
      const state = keyboard?.get();
      const up = detents?.get().highestDetentPosition;
      if (!turned || state?.status !== KEYBOARD_STATUS.SHOWN || up === undefined) return undefined;
      return Math.max(0, up - state.heightWithinContainer);
    },
    (to, before) => {
      if (to !== undefined && to !== before) move?.(to, ANIMATION_SOURCE.SNAP_POINT_CHANGE);
    },
    [turned, keyboard, detents, move],
  );

  useEffect(() => {
    let turned = false;
    const turns = Dimensions.addEventListener('change', () => {
      turned = true;
      setTurned(true);
    });
    const shown = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      ({ endCoordinates }) => {
        setTaken(Dimensions.get('screen').height - endCoordinates.screenY);
        // Any field will do for it to heed the keyboard: no real one is -1.
        if (turned && Platform.OS === 'android') {
          keyboard?.set((state) => ({ ...state, target: state.target ?? -1 }));
        }
      },
    );
    return () => {
      turns.remove();
      shown.remove();
    };
  }, [keyboard]);

  useAnimatedReaction(
    () => keyboard?.get(),
    (state) => {
      if (!taken || state?.status !== KEYBOARD_STATUS.SHOWN) return;
      if (Math.abs(state.height - taken) < 1) return;
      keyboard?.set({ ...state, height: taken });
    },
    [taken, keyboard],
  );
  return null;
}

/** Closes a sheet that was swiped away, under reduced motion. */
const SwipedShutContext = createContext<(() => void) | null>(null);

/**
 * The drag of the sheet. Under reduced motion the sheet is gone in one frame once
 * it is let go of, so one on its way out stays where the finger left it, and
 * fades as any other.
 */
const useFadingGestures: GestureEventsHandlersHookType = () => {
  const handlers = useGestureEventsHandlersDefault();
  const { animatedPosition, animatedDetentsState, enablePanDownToClose } = useBottomSheetInternal();
  const reduced = useReducedMotion();
  const swipedShut = useContext(SwipedShutContext);
  const onEnd = handlers.handleOnEnd;

  const handleOnEnd = useCallback<typeof onEnd>(
    (source, event) => {
      'worklet';
      const { highestDetentPosition: up, closedDetentPosition: shut } = animatedDetentsState.get();
      // Where the finger was taking it, as the sheet itself reckons.
      const aim = animatedPosition.get() + 0.2 * event.velocityY;
      if (
        reduced &&
        swipedShut &&
        enablePanDownToClose &&
        up !== undefined &&
        shut !== undefined &&
        aim > (up + shut) / 2
      ) {
        scheduleOnRN(swipedShut);
        return;
      }
      onEnd(source, event);
    },
    [onEnd, reduced, swipedShut, enablePanDownToClose, animatedPosition, animatedDetentsState],
  );

  return { ...handlers, handleOnEnd };
};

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
 * Around the whole sheet. Under reduced motion it fades, backdrop and all; what
 * is behind it, and a sheet under it, are out of a screen reader's reach; and the
 * escape gesture closes it.
 */
function Frame({
  id,
  stack,
  visibility,
  onClose,
  onSwipedShut,
  children,
}: {
  id: string;
  stack: PanelStack | null;
  visibility: SharedValue<number>;
  onClose: () => void;
  onSwipedShut: () => void;
  children?: ReactNode;
}) {
  const [area, setArea] = useState<number>();
  const top = useTopPanel(stack);
  const under = Platform.OS === 'android' && top !== undefined && top !== id;
  const fade = useAnimatedStyle(() => ({ opacity: visibility.value }));
  return (
    <SwipedShutContext value={onSwipedShut}>
      <Animated.View
        testID="panel-frame"
        style={[StyleSheet.absoluteFill, fade]}
        pointerEvents="box-none"
        accessibilityViewIsModal
        onLayout={(event) => setArea(event.nativeEvent.layout.height)}
        importantForAccessibility={under ? 'no-hide-descendants' : 'auto'}
        onAccessibilityEscape={onClose}
      >
        <AreaContext value={area}>{children}</AreaContext>
      </Animated.View>
    </SwipedShutContext>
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
  // The first one, for good: the frame of the sheet is made with it once.
  const [visibility] = useState(useSharedValue(1));
  const stack = usePanelStack();
  const id = useId();
  const carry = useCarried();
  const [resizing, setResizing] = useState(false);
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
      // Unseen until it is up: a fade begun now would be half over by then.
      visibility.set(reduced ? 0 : 1);
      sheet.current?.present();
      return;
    }
    if (state.current.stage === 'there') {
      visibility.set(reduced ? withTiming(1, timing('slow', 'enter')) : 1);
    }
  }, [reduced, visibility]);

  // On top of the other sheets, and over the page, for as long as it is open.
  useLayoutEffect(() => (open ? stack?.push(id) : undefined), [open, stack, id]);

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

  // Its caller kept it open after a swipe that left it where the finger did.
  useEffect(() => {
    if (swipes && state.current.open && state.current.stage === 'there') {
      sheet.current?.snapToIndex(0);
    }
  }, [swipes]);

  const close = useCallback(() => state.current.onOpenChange(false), []);
  const swipedShut = useCallback(() => {
    Keyboard.dismiss();
    state.current.onOpenChange(false);
    countSwipe();
  }, []);

  // How tall the content is, and whether it has only just changed.
  const content = useRef<{ height?: number; still?: ReturnType<typeof setTimeout> }>({});
  const resized = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    const before = content.current.height;
    content.current.height = height;
    if (before === undefined || before === height || state.current.stage !== 'there') return;
    // One change on its own, which the spring takes; a second hard on its heels
    // is a step of an animation.
    if (content.current.still !== undefined) setResizing(true);
    clearTimeout(content.current.still);
    content.current.still = setTimeout(() => {
      content.current.still = undefined;
      setResizing(false);
    }, durations.instant);
  }, []);
  useEffect(() => () => clearTimeout(content.current.still), []);

  // It has left its place. Under reduce motion the sheet is there before it can
  // report a move, so only the change of its index is heard of.
  const started = useCallback(
    (to: number) => {
      if (state.current.stage !== 'coming' || to < 0) return;
      state.current.stage = 'there';
      if (reduced && state.current.open) visibility.set(withTiming(1, timing('slow', 'enter')));
      // Closed before it came up. A frame later, so that it has left its place.
      requestAnimationFrame(() => {
        if (!state.current.open && state.current.stage === 'there') leave();
      });
    },
    [leave, reduced, visibility],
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

  const container = useCallback(
    ({ children: sheetBody }: { children?: ReactNode }) => (
      <Frame
        id={id}
        stack={stack}
        visibility={visibility}
        onClose={close}
        onSwipedShut={swipedShut}
      >
        {sheetBody}
      </Frame>
    ),
    [id, stack, visibility, close, swipedShut],
  );

  const backdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      // On Android the back button closes it, as it does a dialog, and a screen
      // reader reaches nothing but the content.
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="box-none"
        importantForAccessibility={Platform.OS === 'android' ? 'no-hide-descendants' : 'auto'}
      >
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={1}
          accessibilityLabel="Close"
          // Under reduced motion the sheet would be gone in one frame, so it is
          // asked to close, and fades. Index 0 is where it already is.
          pressBehavior={!dismissible ? 'none' : reduced ? 0 : 'close'}
          {...(dismissible && reduced && { onPress: close })}
          accessible={dismissible}
          style={[props.style, { backgroundColor: overlay }]}
        />
      </View>
    ),
    [overlay, dismissible, reduced, close],
  );
  const background = useCallback(
    (props: BottomSheetBackgroundProps) => <Background {...props} floating={floating} />,
    [floating],
  );

  const margin = window.width >= wide ? (window.width - widest) / 2 : floating ? 12 : 0;
  const room = window.height - insets.top - 48;
  const snapPoints = useMemo(() => {
    if (height === undefined) return undefined;
    // A share of the window: the sheet itself counts from under the status bar.
    const share = /^([\d.]+)%$/.exec(String(height));
    return [share ? Math.min(room, (window.height * Number(share[1])) / 100) : height];
  }, [height, room, window.height]);

  const bottomInset = floating ? insets.bottom + 12 : 0;

  return (
    <BottomSheetModal
      ref={sheet}
      onAnimate={(_from, to) => started(to)}
      onChange={started}
      onDismiss={dismissed}
      // It would take the whole panel as one element for a screen reader, and on
      // Android as a slider named after it.
      accessible={false}
      accessibilityRole={null}
      accessibilityLabel={null}
      stackBehavior="push"
      enablePanDownToClose={dismissible}
      // Only a drag down or up moves the sheet, which leaves one to the side to
      // what is on it: a slider, the months of a calendar.
      activeOffsetY={[-10, 10]}
      failOffsetX={[-10, 10]}
      enableDynamicSizing={height === undefined}
      snapPoints={snapPoints}
      maxDynamicContentSize={room}
      animationConfigs={resizing ? inStep : springs.open}
      gestureEventsHandlersHook={useFadingGestures}
      style={{ marginHorizontal: margin }}
      // A tall sheet that rises for the keyboard stops under the status bar.
      topInset={insets.top}
      detached={floating}
      bottomInset={bottomInset}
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
          // On its way out it takes no more presses: they would act twice.
          <View
            pointerEvents={open ? 'auto' : 'none'}
            className={cn('bg-surface-raised', contentClassName)}
          >
            {carry(header)}
          </View>
        ) : null}
        <View
          testID="panel-content"
          pointerEvents={open ? 'auto' : 'none'}
          onLayout={resized}
          className={contentClassName}
        >
          <ViewportContext value={viewport}>{carry(children)}</ViewportContext>
        </View>
        <FitInsets top={insets.top} bottom={bottomInset} />
        <FitKeyboard />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}
