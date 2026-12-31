import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { durations, easings } from '../theme/tokens';
import { AnimatedView } from './animated';
import { cn } from './cn';
import { popupEdge } from './popup-edge';
import { Portal } from './portal';
import { useKeyboardHeight } from './use-keyboard-height';
import { useViewport, ViewportContext } from './windowed';

/** Between the popup and what it opens from. */
const sideOffset = 8;
/** Between the popup and the edges of the screen. */
const margin = 8;
const tallest = 320;
/** With less room than this on its side, it goes to the other one. */
const cramped = 160;
/** The padding of the panel, above and below its content. */
const padding = 8;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FloatingPopupProps {
  open: boolean;
  /** A press outside, and Android's back button. */
  onClose: () => void;
  /** What it opens from. The view must not be collapsable. */
  anchor: RefObject<ComponentRef<typeof View> | null>;
  className?: string;
  children: ReactNode;
}

const same = (one: Box | null, other: Box) =>
  one !== null &&
  Math.abs(one.x - other.x) < 0.5 &&
  Math.abs(one.y - other.y) < 0.5 &&
  Math.abs(one.width - other.width) < 0.5 &&
  Math.abs(one.height - other.height) < 0.5;

function measure(view: ComponentRef<typeof View> | null, done: (box: Box) => void) {
  view?.measureInWindow((x, y, width, height) => done({ x, y, width, height }));
}

function transition(open: boolean, placed: boolean, reduced: boolean) {
  const curve = easings[open ? 'enter' : 'exit'] as unknown as [number, number, number, number];
  return {
    transitionProperty: reduced
      ? ['opacity']
      : placed
        ? ['opacity', 'transform', 'height']
        : ['opacity', 'transform'],
    transitionDuration: open ? durations.quick : durations.fast,
    transitionTimingFunction: cubicBezier(...curve),
  } as object;
}

function Panel({
  open,
  onClose,
  anchor,
  className,
  children,
  keyboard,
}: FloatingPopupProps & { keyboard: number }) {
  const root = useRef<ComponentRef<typeof View>>(null);
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [screen, setScreen] = useState<Box | null>(null);
  const [at, setAt] = useState<Box | null>(null);
  const [natural, setNatural] = useState<number | null>(null);
  const [placed, setPlaced] = useState(false);
  const viewport = useViewport();

  // What it opens from moves: the keyboard comes, the field grows by a row. So
  // it is followed frame by frame for as long as the popup is there.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      measure(root.current, (next) => setScreen((before) => (same(before, next) ? before : next)));
      measure(anchor.current, (next) => setAt((before) => (same(before, next) ? before : next)));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [anchor]);

  const ready = screen !== null && at !== null && natural !== null;
  // It is drawn in its place first, then shown, so that it has where to grow from.
  useEffect(() => {
    if (!ready) return;
    const next = requestAnimationFrame(() => setPlaced(true));
    return () => cancelAnimationFrame(next);
  }, [ready]);

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => back.remove();
  }, [open, onClose]);

  const draw = () => {
    if (!screen || !at) return null;
    const x = at.x - screen.x;
    const y = at.y - screen.y;
    // Android counts the status bar into the window of the app and leaves the
    // keyboard out of it; iOS has both inside.
    const bottom = Platform.OS === 'ios' ? Math.max(insets.bottom, keyboard) : keyboard;
    const floor = screen.height - bottom - margin;
    const room = {
      below: floor - (y + at.height + sideOffset),
      above: Math.min(y - sideOffset, floor) - insets.top - margin,
    };
    const wanted = Math.min(natural === null ? tallest : natural + padding * 2, tallest);
    const above = room.below < Math.min(wanted, cramped) && room.above > room.below;
    const height = Math.max(0, Math.min(wanted, above ? room.above : room.below));
    const widest = screen.width - insets.left - insets.right - margin * 2;
    const width = Math.min(at.width, widest);
    const left = Math.min(
      Math.max(x, insets.left + margin),
      screen.width - insets.right - margin - width,
    );
    const shown = open && placed;
    const away = above ? 4 : -4;
    const beside = { position: 'absolute' } as const;

    return (
      <>
        {/* Around the field, not over it: a press there still types into it. */}
        {open
          ? [
              { top: 0, left: 0, right: 0, height: Math.max(0, y) },
              { top: y + at.height, left: 0, right: 0, bottom: 0 },
              { top: y, left: 0, width: Math.max(0, x), height: at.height },
              { top: y, left: x + at.width, right: 0, height: at.height },
            ].map((frame, index) => (
              <Pressable
                key={index}
                testID="popup-outside"
                accessible={false}
                importantForAccessibility="no"
                style={[beside, frame]}
                onPress={onClose}
              />
            ))
          : null}
        <AnimatedView
          testID="popup"
          onAccessibilityEscape={onClose}
          pointerEvents={open ? 'auto' : 'none'}
          className={cn(
            'absolute rounded-xl bg-surface-raised p-surface shadow-elevation-4',
            popupEdge,
            className,
          )}
          style={[
            above
              ? { bottom: screen.height - Math.min(y - sideOffset, floor) }
              : { top: y + at.height + sideOffset },
            {
              left,
              width,
              height,
              transformOrigin: above ? 'bottom' : 'top',
              opacity: shown ? 1 : 0,
              transform: [
                { translateY: shown || reduced ? 0 : away },
                { scale: shown || reduced ? 1 : 0.96 },
              ],
            },
            transition(open, placed, reduced),
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="always"
            bounces={false}
            onLayout={viewport.onLayout}
            onScroll={viewport.onScroll}
            scrollEventThrottle={16}
          >
            <View onLayout={(event) => setNatural(event.nativeEvent.layout.height)}>
              <ViewportContext value={viewport}>{children}</ViewportContext>
            </View>
          </ScrollView>
        </AnimatedView>
      </>
    );
  };

  return (
    <View
      testID="popup-screen"
      ref={root}
      collapsable={false}
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
    >
      {draw()}
    </View>
  );
}

/**
 * A list under what it opens from, or above it when there is no room below, that
 * leaves the keyboard and the focus where they are: for a list that is typed to.
 */
export function FloatingPopup(props: FloatingPopupProps) {
  const { open } = props;
  // It stays for as long as it takes to leave.
  const [mounted, setMounted] = useState(open);
  // Heard from here, which is there before the list: iOS says that the keyboard
  // is coming as it sets off, and a list opened by it would be told too late.
  const keyboard = useKeyboardHeight();
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open || !mounted) return;
    const timer = setTimeout(() => setMounted(false), durations.fast);
    return () => clearTimeout(timer);
  }, [open, mounted]);

  if (!mounted) return null;
  return (
    <Portal>
      <Panel {...props} keyboard={keyboard} />
    </Portal>
  );
}
