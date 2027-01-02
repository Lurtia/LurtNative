import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  I18nManager,
  Pressable,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type ViewProps,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { movement, springs } from '../../../lib/motion';
import type { ColorToken } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';

export type SwipeActionTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

export interface SwipeAction {
  /** Said by screen readers and shown under the icon. */
  label: string;
  icon?: ReactNode;
  /** @default 'neutral', or 'danger' for a destructive one */
  tone?: SwipeActionTone;
  onPress: () => void;
  /** It takes the row away: the row slides out as `onPress` runs. @default false */
  destructive?: boolean;
}

export type SwipeSide = 'leading' | 'trailing';

export interface SwipeableRowProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Behind the start of the row, shown by a swipe towards the end. The first is outermost. */
  leadingActions?: readonly SwipeAction[];
  /** Behind the end of the row, shown by a swipe towards the start. The first is outermost. */
  trailingActions?: readonly SwipeAction[];
  /** A long swipe runs the outermost action of that side. @default true */
  fullSwipe?: boolean;
  /** @default false */
  disabled?: boolean;
  /** The side whose actions are now shown, or `null` when it closes. */
  onOpenChange?: (side: SwipeSide | null) => void;
  /** The row, such as a `ListItem`. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const actionWidth = 76;
/** How far of the width a swipe goes before letting go runs the outermost action. */
const fullAt = 0.55;

const tones: Record<SwipeActionTone, { box: string; ink: ColorToken; text: string }> = {
  neutral: { box: 'bg-neutral-soft', ink: 'text', text: 'text-text' },
  accent: { box: 'bg-accent', ink: 'on-accent', text: 'text-on-accent' },
  success: { box: 'bg-success', ink: 'on-success', text: 'text-on-success' },
  warning: { box: 'bg-warning', ink: 'surface', text: 'text-surface' },
  danger: { box: 'bg-danger', ink: 'on-danger', text: 'text-on-danger' },
};

// Made here: `movement` itself cannot be called from a gesture, on the UI thread.
const arm = movement('quick');

// One row is open at a time, as in the lists of a phone.
let closeOpen: (() => void) | null = null;

function Action({
  action,
  index,
  count,
  side,
  x,
  armed,
  onPress,
}: {
  action: SwipeAction;
  index: number;
  count: number;
  side: 1 | -1;
  x: SharedValue<number>;
  armed: SharedValue<number>;
  onPress: (action: SwipeAction) => void;
}) {
  const tone = tones[action.tone ?? (action.destructive ? 'danger' : 'neutral')];
  const color = useColor(tone.ink);
  const box = useAnimatedStyle(() => {
    const shown = Math.max(0, x.value * side);
    const share = shown / count;
    // Past the point of no return the outermost one takes all of it.
    const width = index === 0 ? share + (shown - share) * armed.value : share * (1 - armed.value);
    return { width };
  });

  return (
    <AnimatedView className={cn('overflow-hidden', tone.box)} style={box}>
      <Pressable
        accessibilityRole="button"
        aria-label={action.label}
        onPress={() => onPress(action)}
        className="h-full items-center justify-center gap-1 px-1"
        // The content keeps its width while its box is narrower.
        style={{ minWidth: actionWidth }}
      >
        {renderIcon(action.icon, { size: 20, color })}
        <Text size="xs" weight="semibold" numberOfLines={1} className={tone.text}>
          {action.label}
        </Text>
      </Pressable>
    </AnimatedView>
  );
}

/**
 * A row with actions behind it, shown by a swipe to the side, as in Mail. Screen
 * readers get the same actions on the row itself.
 */
export function SwipeableRow({
  className,
  leadingActions = [],
  trailingActions = [],
  fullSwipe = true,
  disabled = false,
  onOpenChange,
  children,
  onLayout,
  onTouchStart,
  testID,
  ...props
}: SwipeableRowProps) {
  const x = useSharedValue(0);
  const start = useSharedValue(0);
  const width = useSharedValue(0);
  const armed = useSharedValue(0);
  const past = useSharedValue(false);
  // Which side the finger has uncovered: its buttons are drawn only then.
  const [side, setSide] = useState<SwipeSide | null>(null);
  const [open, setOpen] = useState<SwipeSide | null>(null);
  // A destructive action has run and the row is on its way out.
  const [leaving, setLeaving] = useState(false);
  // The same, answering at once, before the next render.
  const [gone] = useState(() => {
    let value = false;
    return { is: () => value, set: (next: boolean) => void (value = next) };
  });

  // Which way a swipe towards the end goes: `x` counts from the left either way.
  const forward = I18nManager.isRTL ? -1 : 1;
  const leading = leadingActions.length;
  const trailing = trailingActions.length;

  const report = useRef(onOpenChange);
  useLayoutEffect(() => {
    report.current = onOpenChange;
  });

  const close = useCallback(() => {
    armed.set(withTiming(0, movement('quick')));
    x.set(withSpring(0, springs.close));
    setOpen(null);
  }, [armed, x]);

  const settle = useCallback(
    (to: SwipeSide | null) => {
      setOpen(to);
      if (to) {
        if (closeOpen && closeOpen !== close) closeOpen();
        closeOpen = close;
      } else if (closeOpen === close) closeOpen = null;
    },
    [close],
  );
  useEffect(() => () => void (closeOpen === close && (closeOpen = null)), [close]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    report.current?.(open);
  }, [open]);

  const run = useCallback(
    (action: SwipeAction, from: 1 | -1) => {
      // It can be pressed, swiped or asked for again before it has gone.
      if (gone.is()) return;
      if (!action.destructive) {
        close();
        action.onPress();
        return;
      }
      settle(null);
      armed.set(withTiming(1, movement('quick')));
      x.set(withTiming(from * width.value, movement('base')));
      gone.set(true);
      setLeaving(true);
      action.onPress();
    },
    [armed, close, gone, settle, width, x],
  );

  // Still here after a destructive action: whoever was asked has kept the row,
  // so it comes back.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      gone.set(false);
      setLeaving(false);
      close();
    }, 700);
    return () => clearTimeout(timer);
  }, [leaving, gone, close]);

  const commit = (from: 1 | -1) => {
    const action = from === forward ? leadingActions[0] : trailingActions[0];
    if (action) run(action, from);
  };

  useAnimatedReaction(
    () => (Math.abs(x.value) <= 0.5 ? null : x.value * forward > 0 ? 'leading' : 'trailing'),
    (now, before) => {
      if (now !== before) scheduleOnRN(setSide, now);
    },
  );

  const pan = Gesture.Pan()
    .withTestId(`${testID ?? 'swipeable-row'}-pan`)
    .enabled(!disabled && !leaving && leading + trailing > 0)
    .activeOffsetX([-12, 12])
    .failOffsetY([-12, 12])
    .onStart(() => {
      'worklet';
      start.set(x.value);
      past.set(false);
    })
    .onUpdate((event) => {
      'worklet';
      let next = start.value + event.translationX;
      const actions = next * forward > 0 ? leading : trailing;
      const room = actions * actionWidth;
      // Where there is nothing to show, or no further to go, it resists.
      if (actions === 0) next *= 0.15;
      else if (!fullSwipe && Math.abs(next) > room) {
        next = Math.sign(next) * (room + (Math.abs(next) - room) * 0.2);
      }
      x.set(next);
      const far = fullSwipe && actions > 0 && Math.abs(next) > width.value * fullAt;
      if (far !== past.value) {
        past.set(far);
        armed.set(withTiming(far ? 1 : 0, arm));
      }
    })
    .onEnd((event, success) => {
      'worklet';
      const from = x.value > 0 ? 1 : -1;
      const actions = from === forward ? leading : trailing;
      const room = actions * actionWidth;
      if (past.value && success) {
        past.set(false);
        scheduleOnRN(commit, from);
        return;
      }
      // Where the finger would have sent it.
      const reach = (x.value + event.velocityX * 0.1) * from;
      const stays = success && actions > 0 && reach > room / 2;
      armed.set(withTiming(0, arm));
      x.set(
        withSpring(stays ? from * room : 0, {
          ...(stays ? springs.open : springs.close),
          velocity: event.velocityX,
          reduceMotion: ReduceMotion.System,
        }),
      );
      scheduleOnRN(settle, stays ? (from === forward ? 'leading' : 'trailing') : null);
    });

  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const actions = [...leadingActions, ...trailingActions];
  // The row is what a screen reader stops at, so the actions go on it, after
  // those it already has.
  let row = children;
  if (isValidElement<ViewProps>(children) && !disabled && actions.length > 0) {
    const { accessibilityActions = [], onAccessibilityAction } = children.props;
    row = cloneElement(children, {
      // A row that is not pressed is not an element of its own, and its actions
      // would be on nothing that a screen reader stops at.
      accessible: true,
      accessibilityActions: [
        ...accessibilityActions.filter(
          (own) => !actions.some((action) => action.label === own.name),
        ),
        ...actions.map((action) => ({ name: action.label, label: action.label })),
      ],
      onAccessibilityAction: (event: AccessibilityActionEvent) => {
        const action = actions.find((each) => each.label === event.nativeEvent.actionName);
        if (!action) onAccessibilityAction?.(event);
        else run(action, leadingActions.includes(action) === (forward === 1) ? 1 : -1);
      },
    });
  }

  const actionsOf = (name: SwipeSide, list: readonly SwipeAction[]) => {
    const from = (name === 'leading') === (forward === 1) ? 1 : -1;
    return side === name ? (
      <View
        className={cn(
          'absolute inset-y-0',
          name === 'leading' ? 'start-0 flex-row' : 'end-0 flex-row-reverse',
        )}
        // While closed its buttons are not there to be found.
        aria-hidden={open !== name}
        accessibilityElementsHidden={open !== name}
        importantForAccessibility={open === name ? 'auto' : 'no-hide-descendants'}
      >
        {list.map((action, index) => (
          <Action
            key={action.label}
            action={action}
            index={index}
            count={list.length}
            side={from}
            x={x}
            armed={armed}
            onPress={(pressed) => run(pressed, from)}
          />
        ))}
      </View>
    ) : null;
  };

  return (
    <View
      {...props}
      testID={testID}
      // A touch on this row closes the one that is open elsewhere.
      onTouchStart={(event) => {
        onTouchStart?.(event);
        if (closeOpen && closeOpen !== close) {
          closeOpen();
          closeOpen = null;
        }
      }}
      className={cn('overflow-hidden', className)}
      onLayout={(event) => {
        onLayout?.(event);
        width.set(event.nativeEvent.layout.width);
      }}
    >
      {actionsOf('leading', leadingActions)}
      {actionsOf('trailing', trailingActions)}
      <GestureDetector gesture={pan}>
        <Animated.View style={moved}>
          {row}
          {/* A press on an open row closes it instead of pressing it. */}
          {open ? (
            <Pressable
              testID="swipe-close"
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              onPress={close}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
