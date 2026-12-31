import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  I18nManager,
  Keyboard,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  type ScrollViewProps,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResolveClassNames, withUniwind } from 'uniwind';

import { RevealContext, type Reveal } from '../../../lib/reveal';
import { durations } from '../../../theme/tokens';
import type { SafeAreaEdge } from '../safe-area/safe-area';

const Avoiding = withUniwind(KeyboardAvoidingView);
/** The least room between what is typed and the keyboard. */
const gap = 12;
const every: readonly SafeAreaEdge[] = ['top', 'bottom', 'left', 'right'];

/** The padding of the content with the insets added to it, side by side. */
function padded(style: ViewStyle, insets: Record<SafeAreaEdge, number>): ViewStyle {
  // `start` and `end` win over `left` and `right`, so they are folded into them.
  const { paddingStart, paddingEnd, ...rest } = style;
  const rtl = I18nManager.isRTL;
  const side = (value: ViewStyle['padding'], inset: number) => {
    const own = value ?? 0;
    // A share of the width cannot be added to; it stays as asked for.
    return typeof own === 'number' ? own + inset : own;
  };
  const { padding, paddingHorizontal, paddingVertical } = style;
  return {
    ...rest,
    paddingTop: side(style.paddingTop ?? paddingVertical ?? padding, insets.top),
    paddingBottom: side(style.paddingBottom ?? paddingVertical ?? padding, insets.bottom),
    paddingLeft: side(
      (rtl ? paddingEnd : paddingStart) ?? style.paddingLeft ?? paddingHorizontal ?? padding,
      insets.left,
    ),
    paddingRight: side(
      (rtl ? paddingStart : paddingEnd) ?? style.paddingRight ?? paddingHorizontal ?? padding,
      insets.right,
    ),
  };
}

export interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  /** For the outermost element. */
  className?: string;
  contentContainerClassName?: string;
  /** How far down the screen the view starts, such as the height of a header. @default 0 */
  keyboardVerticalOffset?: number;
  /**
   * The screen edges the content keeps clear of, added to its own padding. Leave
   * out `top` under an `AppBar`, and `bottom` above a tab bar.
   * @default all four
   */
  edges?: readonly SafeAreaEdge[];
  ref?: Ref<ComponentRef<typeof ScrollView>>;
}

/**
 * A scrolling screen for forms: the keyboard does not cover the field being
 * typed in, also as an editor grows with its text, a press on a button works while it is open, and the content keeps
 * clear of the notch and the home indicator.
 */
export function KeyboardAwareScrollView({
  className,
  keyboardVerticalOffset = 0,
  edges = every,
  contentContainerClassName,
  contentContainerStyle,
  onScroll,
  children,
  ref,
  ...props
}: KeyboardAwareScrollViewProps) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  // Read here rather than by the ScrollView, so that the insets add to them.
  const classes = useResolveClassNames(contentContainerClassName ?? '');
  const content = StyleSheet.flatten([classes, contentContainerStyle]) as ViewStyle;
  const inset = (edge: SafeAreaEdge) => (edges.includes(edge) ? insets[edge] : 0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useImperativeHandle(ref, () => scroll.current!);
  const offset = useRef(0);

  const grown = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const reveal = useCallback<Reveal>(
    (view, by) => {
      if (by <= 0 || !Keyboard.isVisible()) return;
      grown.current += by;
      clearTimeout(timer.current);
      // Once the box around it has eased to its new height.
      timer.current = setTimeout(() => {
        // No further than it grew: what is read higher up stays in sight.
        const most = grown.current + gap;
        grown.current = 0;
        view?.measureInWindow((_x, y, _width, height) => {
          const keyboard = Keyboard.metrics();
          const hidden = keyboard ? y + height + gap - keyboard.screenY : 0;
          if (hidden <= 0) return;
          const to = offset.current + Math.min(hidden, most);
          scroll.current?.scrollTo({ y: to, animated: !reduced });
        });
      }, durations.base);
    },
    [reduced],
  );

  return (
    <Avoiding
      behavior="padding"
      keyboardVerticalOffset={keyboardVerticalOffset}
      className={className ?? 'flex-1'}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={padded(content, {
          top: inset('top'),
          bottom: inset('bottom'),
          left: inset('left'),
          right: inset('right'),
        })}
        scrollEventThrottle={16}
        {...props}
        ref={scroll}
        onScroll={(event) => {
          offset.current = event.nativeEvent.contentOffset.y;
          onScroll?.(event);
        }}
      >
        <RevealContext value={reveal}>{children}</RevealContext>
      </ScrollView>
    </Avoiding>
  );
}
