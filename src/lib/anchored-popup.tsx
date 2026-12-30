import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { durations, easings } from '../theme/tokens';
import { AnimatedView } from './animated';
import { cn } from './cn';
import { popupEdge } from './popup-edge';
import { useKeyboardHeight } from './use-keyboard-height';
import { useViewport, ViewportContext } from './windowed';

/** Between the popup and what it opens from. */
const sideOffset = 8;
/** Between the popup and the edges of the screen. */
const margin = 8;
const tallest = 400;
const narrowest = 160;
/** With less room than this on its side, it goes to the other one. */
const cramped = 160;

type Side = 'top' | 'bottom';

interface Frame {
  /** What it opens from, inside the screen. */
  anchor: { x: number; y: number; width: number; height: number };
  screen: { width: number; height: number };
}

export interface AnchoredPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What it opens from. The view must not be collapsable. */
  anchor: RefObject<ComponentRef<typeof View> | null>;
  /** Stays at the top while the rest scrolls. */
  header?: ReactNode;
  className?: string;
  /** In place of the width of what it opens from. */
  width?: number | undefined;
  /** The most it may be high. @default 400 */
  maxHeight?: number | undefined;
  children: ReactNode;
}

/**
 * Where a view is on the screen. Android's `measureInWindow` leaves the status
 * bar out in the app's window but not in a modal's; `measure` counts from the
 * top of either.
 */
function onScreen(
  view: ComponentRef<typeof View> | null,
  done: (x: number, y: number, width: number, height: number) => void,
) {
  if (Platform.OS === 'android') {
    view?.measure((_x, _y, width, height, pageX, pageY) => done(pageX, pageY, width, height));
    return;
  }
  view?.measureInWindow(done);
}

function transition(open: boolean, placed: boolean, reduced: boolean) {
  const curve = easings[open ? 'enter' : 'exit'] as unknown as [number, number, number, number];
  return {
    // Once in its place, it moves and resizes to where it goes next.
    transitionProperty: reduced
      ? ['opacity']
      : placed
        ? ['opacity', 'transform', 'top', 'height']
        : ['opacity', 'transform'],
    transitionDuration: open ? durations.quick : durations.fast,
    transitionTimingFunction: cubicBezier(...curve),
  } as object;
}

function Panel({
  open,
  onOpenChange,
  anchor,
  header,
  className,
  width: ownWidth,
  maxHeight = tallest,
  children,
}: AnchoredPopupProps) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState<Frame | null>(null);
  const [natural, setNatural] = useState<number | null>(null);
  const [chosen, setChosen] = useState<Side | null>(null);
  const [placed, setPlaced] = useState(false);
  const viewport = useViewport();
  // What scrolls, the view it scrolls in, and what the panel holds besides that.
  const [content, setContent] = useState<number | null>(null);
  const [view, setView] = useState<number | null>(null);
  const [rest, setRest] = useState<number | null>(null);
  if (rest === null && natural !== null && view !== null) setRest(Math.max(0, natural - view));

  const measure = useCallback(
    (width: number, height: number) => {
      onScreen(root.current, (rootX, rootY) => {
        onScreen(anchor.current, (x, y, anchorWidth, anchorHeight) => {
          setFrame({
            anchor: { x: x - rootX, y: y - rootY, width: anchorWidth, height: anchorHeight },
            screen: { width, height },
          });
        });
      });
    },
    [anchor],
  );

  // Below, unless it only fits above. It is chosen once, by the height it would
  // like to have, so that a search does not move it from one side to the other.
  const floor = frame ? frame.screen.height - Math.max(insets.bottom, keyboard) - margin : 0;
  const room: Record<Side, number> = frame
    ? {
        bottom: floor - (frame.anchor.y + frame.anchor.height + sideOffset),
        top: Math.min(frame.anchor.y - sideOffset, floor) - insets.top - margin,
      }
    : { bottom: 0, top: 0 };
  if (frame && natural !== null && chosen === null) {
    const above = natural > room.bottom && (natural <= room.top || room.top > room.bottom);
    setChosen(above ? 'top' : 'bottom');
  }

  // It is drawn in its place first, then shown, so that it has where to grow from.
  const ready = chosen !== null;
  useEffect(() => {
    if (!ready) return;
    const next = requestAnimationFrame(() => setPlaced(true));
    return () => cancelAnimationFrame(next);
  }, [ready]);

  const panel = () => {
    if (!frame) return null;
    const { anchor: at, screen } = frame;
    let side: Side = chosen ?? 'bottom';
    // The keyboard may take the room it had.
    const other: Side = side === 'bottom' ? 'top' : 'bottom';
    if (room[side] < Math.min(natural ?? 0, cramped) && room[other] > room[side]) side = other;

    // As high as it would like to be, once what it holds has been measured.
    const full = rest === null || content === null ? null : Math.min(maxHeight, rest + content);
    // What has no search, such as a wheel under its boxes, is moved rather than
    // cut by the keyboard: to the other side, or over what it opens from.
    let over = false;
    const whole = full ?? natural;
    if (!header && keyboard > 0 && chosen !== null && whole !== null && room[side] < whole) {
      const across: Side = side === 'bottom' ? 'top' : 'bottom';
      if (room[across] >= whole) side = across;
      else over = true;
    }
    const space = over
      ? floor - insets.top - margin
      : chosen === null
        ? Math.max(room.bottom, room.top)
        : room[side];
    const height = full === null || chosen === null ? null : Math.max(0, Math.min(full, space));

    const widest = screen.width - insets.left - insets.right - margin * 2;
    const width = Math.min(ownWidth ?? Math.max(at.width, narrowest), widest);
    // Centred on the field, but never past an edge.
    const left = Math.min(
      Math.max(at.x + (at.width - width) / 2, insets.left + margin),
      screen.width - insets.right - margin - width,
    );
    const below = at.y + at.height + sideOffset;
    const above = Math.min(at.y - sideOffset, floor);
    const position =
      height === null
        ? over
          ? { bottom: screen.height - floor }
          : side === 'bottom'
            ? { top: below }
            : { bottom: screen.height - above }
        : { top: over ? floor - height : side === 'bottom' ? below : above - height, height };
    const shown = open && placed;
    const away = side === 'bottom' ? -4 : 4;

    return (
      <AnimatedView
        testID="popup"
        onLayout={(event) => {
          if (chosen === null) setNatural(event.nativeEvent.layout.height);
        }}
        className={cn(
          'absolute rounded-xl bg-surface-raised p-surface shadow-elevation-4',
          popupEdge,
          className,
        )}
        style={[
          position,
          {
            left,
            width,
            maxHeight: Math.max(0, Math.min(maxHeight, space)),
            transformOrigin: side === 'bottom' ? 'top' : 'bottom',
            opacity: shown ? 1 : 0,
            transform: [
              { translateY: shown || reduced ? 0 : away },
              { scale: shown || reduced ? 1 : 0.96 },
            ],
          },
          transition(open, placed, reduced),
        ]}
      >
        {header}
        <ScrollView
          testID="popup-scroll"
          keyboardShouldPersistTaps="handled"
          bounces={false}
          className="shrink"
          onLayout={(event) => {
            const measured = event.nativeEvent.layout.height;
            setView((before) => before ?? measured);
            viewport.onLayout(event);
          }}
          onContentSizeChange={(_width, measured) => setContent(measured)}
          onScroll={viewport.onScroll}
          scrollEventThrottle={16}
        >
          <ViewportContext value={viewport}>{children}</ViewportContext>
        </ScrollView>
      </AnimatedView>
    );
  };

  return (
    <View
      testID="popup-screen"
      ref={root}
      collapsable={false}
      style={StyleSheet.absoluteFill}
      // Around the backdrop too, so that a screen reader can close from it.
      accessibilityViewIsModal
      onAccessibilityEscape={() => onOpenChange(false)}
      onLayout={(event) => measure(event.nativeEvent.layout.width, event.nativeEvent.layout.height)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close"
        style={StyleSheet.absoluteFill}
        onPress={() => onOpenChange(false)}
      />
      {panel()}
    </View>
  );
}

/**
 * A popover under what it opens from, or above it when there is no room below,
 * and always wholly on screen. A press outside, Android's back button and the
 * escape gesture of a screen reader close it.
 */
export function AnchoredPopup(props: AnchoredPopupProps) {
  const { open, onOpenChange } = props;
  // It stays for as long as it takes to leave.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open || !mounted) return;
    const timer = setTimeout(() => setMounted(false), durations.fast);
    return () => clearTimeout(timer);
  }, [open, mounted]);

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
      onRequestClose={() => onOpenChange(false)}
    >
      {/* On Android a modal is a window of its own, which needs its own root for gestures. */}
      <GestureHandlerRootView style={StyleSheet.absoluteFill}>
        <Panel {...props} />
      </GestureHandlerRootView>
    </Modal>
  );
}
