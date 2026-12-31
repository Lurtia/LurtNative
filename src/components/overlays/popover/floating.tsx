// A panel by what it opens from, on whichever side of it has the room. Popover,
// and Menu, Picker and ActionSheet on wide screens, are drawn with it. It grew
// from `AnchoredPopup` of the foundation, which `Select` uses.
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  I18nManager,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type Role,
} from 'react-native';
import { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { useViewport, ViewportContext } from '../../../lib/windowed';
import { cn } from '../../../lib/cn';
import { popupEdge } from '../../../lib/popup-edge';
import { useKeyboardHeight } from '../../../lib/use-keyboard-height';
import { durations, easings } from '../../../theme/tokens';
import { useColor, useThemeName } from '../../../theme/use-theme';
import { OverlayModal } from '../shared/overlay-modal';
import { place, type Align, type Frame, type Placement, type Rect } from './place';

/** Between the panel and the edges of the screen. */
const margin = 8;

export interface FloatingProps {
  open: boolean;
  onClose: () => void;
  /** What it opens from. Without one, or before it is measured, the middle of the screen. */
  anchor?: RefObject<ComponentRef<typeof View> | null>;
  placement?: Placement;
  align?: Align;
  sideOffset?: number;
  alignOffset?: number;
  width: number;
  /** As tall as it gets before it scrolls. @default 400 */
  maxHeight?: number;
  /** A point toward what it opens from. */
  arrow?: boolean;
  label?: string;
  role?: Role;
  /** Goes on the panel. */
  className?: string;
  /** Stays at the top while the rest scrolls. */
  header?: ReactNode;
  /** Stays at the bottom. */
  footer?: ReactNode;
  /** Goes on what scrolls. */
  contentClassName?: string;
  children: ReactNode;
}

/**
 * Where a view is on the screen. Android's `measureInWindow` leaves the status
 * bar out in the app's window but not in a modal's; `measure` counts from the
 * top of either.
 */
function onScreen(view: ComponentRef<typeof View> | null, done: (rect: Rect) => void) {
  if (Platform.OS === 'android') {
    view?.measure((_x, _y, width, height, pageX, pageY) =>
      done({ x: pageX, y: pageY, width, height }),
    );
    return;
  }
  view?.measureInWindow((x, y, width, height) => done({ x, y, width, height }));
}

function transition(open: boolean, reduced: boolean) {
  const curve = easings[open ? 'enter' : 'exit'] as unknown as [number, number, number, number];
  return {
    transitionProperty: reduced ? ['opacity'] : ['opacity', 'transform'],
    transitionDuration: open ? durations.quick : durations.fast,
    transitionTimingFunction: cubicBezier(...curve),
  } as object;
}

const arrowPaths = {
  // The point of each faces what the panel opens from. Left open along the panel,
  // so that a line around it runs on into the edge of the panel.
  bottom: 'M0 7 L5.6 1.4 Q7 0 8.4 1.4 L14 7',
  top: 'M0 0 L5.6 5.6 Q7 7 8.4 5.6 L14 0',
  right: 'M7 0 L1.4 5.6 Q0 7 1.4 8.4 L7 14',
  left: 'M0 0 L5.6 5.6 Q7 7 5.6 8.4 L0 14',
};

function Arrow({ side, at }: { side: Placement; at: number }) {
  const color = useColor('surface-raised');
  // The edge of the panel in the dark theme; see `popupEdge`.
  const line = useColor('divider');
  const dark = useThemeName() === 'dark';
  const flat = side === 'top' || side === 'bottom';
  const edge = {
    bottom: { top: -6, left: at - 7 },
    top: { bottom: -6, left: at - 7 },
    right: { left: -6, top: at - 7 },
    left: { right: -6, top: at - 7 },
  }[side];
  return (
    <View testID="arrow" aria-hidden pointerEvents="none" style={[{ position: 'absolute' }, edge]}>
      <Svg width={flat ? 14 : 7} height={flat ? 7 : 14}>
        <Path d={arrowPaths[side]} fill={color} stroke={dark ? line : 'none'} strokeWidth={1} />
      </Svg>
    </View>
  );
}

function Panel({
  open,
  onClose,
  anchor,
  placement = 'bottom',
  align = 'start',
  sideOffset = 8,
  alignOffset = 0,
  width: wanted,
  maxHeight = 400,
  arrow = false,
  label,
  role,
  className,
  header,
  footer,
  contentClassName,
  children,
}: FloatingProps) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const root = useRef<ComponentRef<typeof View>>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [natural, setNatural] = useState<number | null>(null);
  const viewport = useViewport();
  const [chosen, setChosen] = useState<Placement | null>(null);
  const [placed, setPlaced] = useState(false);

  const measure = useCallback(
    (width: number, height: number) => {
      onScreen(root.current, (origin) => {
        const screen = { width, height };
        const middle = { x: width / 2, y: height / 2, width: 0, height: 0 };
        if (!anchor?.current) {
          setFrame({ anchor: middle, screen });
          return;
        }
        onScreen(anchor.current, (rect) => {
          setFrame({
            anchor: { ...rect, x: rect.x - origin.x, y: rect.y - origin.y },
            screen,
          });
        });
      });
    },
    [anchor],
  );

  const widest = frame ? frame.screen.width - insets.left - insets.right - margin * 2 : wanted;
  const width = Math.min(wanted, widest);
  const spot = frame
    ? place({
        frame,
        placement,
        align:
          I18nManager.isRTL && align !== 'center' ? (align === 'start' ? 'end' : 'start') : align,
        sideOffset,
        alignOffset,
        width,
        height: natural,
        tallest: maxHeight,
        chosen,
        edges: {
          top: insets.top + margin,
          bottom: frame.screen.height - Math.max(insets.bottom, keyboard) - margin,
          left: insets.left + margin,
          right: frame.screen.width - insets.right - margin,
        },
      })
    : null;
  // The side is chosen once, by the height it would like to have, so that content
  // that changes does not move it from one side to the other.
  if (spot && natural !== null && chosen === null) setChosen(spot.side);

  // It is drawn in its place first, then shown, so that it has where to grow from.
  const ready = chosen !== null;
  useEffect(() => {
    if (!ready) return;
    const next = requestAnimationFrame(() => setPlaced(true));
    return () => cancelAnimationFrame(next);
  }, [ready]);

  const shown = open && placed;
  const side = spot?.side ?? placement;
  const away = {
    bottom: { x: 0, y: -4 },
    top: { x: 0, y: 4 },
    right: { x: -4, y: 0 },
    left: { x: 4, y: 0 },
  }[side];
  const origin = { bottom: 'top', top: 'bottom', right: 'left', left: 'right' }[side];

  return (
    <View
      ref={root}
      collapsable={false}
      style={StyleSheet.absoluteFill}
      onLayout={(event) => measure(event.nativeEvent.layout.width, event.nativeEvent.layout.height)}
    >
      <Pressable
        testID="backdrop"
        accessibilityRole="button"
        accessibilityLabel="Close"
        style={StyleSheet.absoluteFill}
        onPress={onClose}
      />
      {/* There before it has a place, out of sight, so that it can be measured. */}
      <AnimatedView
        testID="popover"
        pointerEvents="box-none"
        className="absolute"
        style={[
          spot?.position ?? { top: 0, left: 0 },
          {
            width,
            transformOrigin: origin,
            opacity: shown ? 1 : 0,
            transform: [
              { translateX: shown || reduced ? 0 : away.x },
              { translateY: shown || reduced ? 0 : away.y },
              { scale: shown || reduced ? 1 : 0.96 },
            ],
          },
          transition(open, reduced),
        ]}
      >
        <View
          role={role}
          aria-label={label}
          className={cn('rounded-xl bg-surface-raised shadow-soft-5', popupEdge, className)}
          style={{ maxHeight: spot?.maxHeight ?? maxHeight }}
          onLayout={(event) => {
            const next = event.nativeEvent.layout.height;
            // Only what it takes to choose a side, and to centre it beside its anchor.
            if (chosen === null || side === 'left' || side === 'right') setNatural(next);
          }}
        >
          {header}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            bounces={false}
            className="shrink grow-0"
            contentContainerClassName={contentClassName}
            onLayout={viewport.onLayout}
            onScroll={viewport.onScroll}
            scrollEventThrottle={16}
          >
            <ViewportContext value={viewport}>
              <AutoHeight>{children}</AutoHeight>
            </ViewportContext>
          </ScrollView>
          {footer}
        </View>
        {arrow && spot ? <Arrow side={side} at={spot.arrow} /> : null}
      </AnimatedView>
    </View>
  );
}

/**
 * The panel in its own window. A press outside, Android's back button and the
 * escape gesture of a screen reader close it.
 */
export function Floating(props: FloatingProps) {
  return (
    <OverlayModal open={props.open} onRequestClose={props.onClose} exit="fast">
      <Panel {...props} />
    </OverlayModal>
  );
}
