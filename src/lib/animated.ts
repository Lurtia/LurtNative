import { type ComponentProps, type ComponentType, type Ref, type ComponentRef } from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';
import Animated from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

// Wrapped from the outside, so that Reanimated sees the styles of the classes and
// can move between them.
export const AnimatedView = withUniwind(Animated.View) as ComponentType<
  ComponentProps<typeof Animated.View> & { className?: string }
>;

export const AnimatedText = withUniwind(Animated.Text) as ComponentType<
  ComponentProps<typeof Animated.Text> & { className?: string }
>;

const Press = Animated.createAnimatedComponent(Pressable);

type Animation = Pick<ComponentProps<typeof Animated.View>, 'entering' | 'exiting' | 'layout'>;

export const AnimatedPressable = withUniwind(Press) as unknown as ComponentType<
  PressableProps & Animation & { className?: string; ref?: Ref<ComponentRef<typeof View>> }
>;
