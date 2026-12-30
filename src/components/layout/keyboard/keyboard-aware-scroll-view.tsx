import { type Ref, type ComponentRef } from 'react';
import { KeyboardAvoidingView, ScrollView, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

const Avoiding = withUniwind(KeyboardAvoidingView);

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
 * typed in, a press on a button works while it is open, and the content keeps
 * clear of the notch and the home indicator.
 */
export function KeyboardAwareScrollView({
  className,
  keyboardVerticalOffset = 0,
  contentContainerStyle,
  ...props
}: KeyboardAwareScrollViewProps) {
  const insets = useSafeAreaInsets();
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
        {...props}
      />
    </Avoiding>
  );
}
