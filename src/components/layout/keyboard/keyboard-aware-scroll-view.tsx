import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ComponentRef,
  type Ref,
} from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, type ScrollViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

import { RevealContext, type Reveal } from '../../../lib/reveal';
import { durations } from '../../../theme/tokens';

const Avoiding = withUniwind(KeyboardAvoidingView);
/** The least room between what is typed and the keyboard. */
const gap = 12;

export interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  /** For the outermost element. */
  className?: string;
  contentContainerClassName?: string;
  /** How far down the screen the view starts, such as the height of a header. @default 0 */
  keyboardVerticalOffset?: number;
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
  contentContainerStyle,
  onScroll,
  children,
  ref,
  ...props
}: KeyboardAwareScrollViewProps) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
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
        contentContainerStyle={[
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
          contentContainerStyle,
        ]}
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
