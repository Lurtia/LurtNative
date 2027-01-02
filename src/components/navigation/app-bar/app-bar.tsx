import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import type { ReactNode, ComponentRef, Ref } from 'react';
import { I18nManager, View, type ViewProps } from 'react-native';
import { LayoutAnimationConfig, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout, movement, timing } from '../../../lib/motion';
import { IconButton } from '../../forms/button';
import { Heading, Text } from '../../typography/text';
import type { AppBarScroll } from './use-app-bar-scroll';

export interface AppBarProps extends ViewProps {
  className?: string;
  /** The name of the screen. */
  title: string;
  /** A short line under the title, such as who is online. */
  description?: string;
  /**
   * The screen starts with an `AppBarLargeTitle`: the bar's own title waits
   * until that one has scrolled away. Needs `scroll`.
   * @default false
   */
  large?: boolean;
  /** From `useAppBarScroll`: the bar draws an edge once the page is under it. */
  scroll?: AppBarScroll;
  /** Draws a back button. */
  onBack?: () => void;
  /** The name of the back button. @default 'Back' */
  backLabel?: string;
  /** What comes before the title, such as a `SidebarTrigger`. */
  leading?: ReactNode;
  /** What comes after it: a few `IconButton`s. */
  actions?: ReactNode;
  /** Keep clear of the status bar and the notch. @default true */
  safeArea?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The bar at the top of a screen: where you are, the way back and what you can do. */
export function AppBar({
  className,
  title,
  description,
  large = false,
  scroll,
  onBack,
  backLabel = 'Back',
  leading,
  actions,
  safeArea = true,
  style,
  ...props
}: AppBarProps) {
  const insets = useSafeAreaInsets();
  const offset = scroll?.offset;
  const collapse = scroll?.collapse;
  const waits = large && scroll !== undefined;

  // Made here: a worklet cannot call the functions that make them.
  const appear = timing('quick');
  const slide = movement('base');
  const heading = useAnimatedStyle(() => {
    const shown = !waits || (offset?.get() ?? 0) > (collapse?.get() ?? 0);
    return {
      opacity: withTiming(shown ? 1 : 0, appear),
      transform: [{ translateY: withTiming(shown ? 0 : 6, slide) }],
    };
  });
  const edge = useAnimatedStyle(() => ({
    opacity: withTiming((offset?.get() ?? 0) > 1 ? 1 : 0, appear),
  }));

  return (
    <View
      {...props}
      className={cn('z-10 bg-bg', className)}
      style={[
        safeArea && {
          paddingTop: insets.top,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
        style,
      ]}
    >
      <LayoutAnimationConfig skipEntering>
        <View className="min-h-14 flex-row items-center gap-1 px-2">
          {leading}
          {onBack && (
            <AnimatedView {...fade()}>
              <IconButton variant="ghost-neutral" size="md" aria-label={backLabel} onPress={onBack}>
                <ArrowLeft
                  style={I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                />
              </IconButton>
            </AnimatedView>
          )}
          <AnimatedView
            layout={layout()}
            className="min-w-0 flex-1 justify-center px-2"
            style={heading}
            // With a large title on the page, that one is the screen's header.
            aria-hidden={waits}
            accessibilityElementsHidden={waits}
            importantForAccessibility={waits ? 'no-hide-descendants' : 'auto'}
          >
            <AnimatedView key={`title ${title}`} {...fade()}>
              <Heading level="h5" numberOfLines={1}>
                {title}
              </Heading>
            </AnimatedView>
            {description !== undefined && (
              <AnimatedView key={`subtitle ${description}`} {...fade()}>
                <Text size="sm" tone="muted" numberOfLines={1}>
                  {description}
                </Text>
              </AnimatedView>
            )}
          </AnimatedView>
          {actions !== undefined && (
            <AnimatedView {...fade()} layout={layout()} className="flex-row items-center gap-1">
              {actions}
            </AnimatedView>
          )}
        </View>
      </LayoutAnimationConfig>
      <AnimatedView
        pointerEvents="none"
        className="absolute inset-x-0 bottom-0 h-px bg-line"
        style={edge}
      />
    </View>
  );
}

export interface AppBarLargeTitleProps extends ViewProps {
  className?: string;
  /** A short line under the title. */
  description?: string;
  /** From `useAppBarScroll`, the one the `AppBar` has. */
  scroll?: AppBarScroll;
  /** The name of the screen. */
  children: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The large title of an `AppBar`: the first thing in the page that scrolls, so
 * that it leaves with the page while the bar takes the name over.
 */
export function AppBarLargeTitle({
  className,
  description,
  scroll,
  children,
  style,
  onLayout,
  ...props
}: AppBarLargeTitleProps) {
  const offset = scroll?.offset;
  const collapse = scroll?.collapse;
  const gone = useAnimatedStyle(() => {
    const over = collapse?.get() ?? 1;
    const at = Math.max(0, offset?.get() ?? 0);
    return { opacity: 1 - Math.min(1, at / Math.max(1, over)) };
  });

  return (
    <AnimatedView
      {...props}
      onLayout={(event) => {
        const { y, height } = event.nativeEvent.layout;
        collapse?.set(Math.max(1, y + height - 8));
        onLayout?.(event);
      }}
      className={cn('gap-1', className)}
      style={[gone, style]}
    >
      <Heading level="h2">{children}</Heading>
      {description !== undefined && (
        <Text size="md" tone="muted">
          {description}
        </Text>
      )}
    </AnimatedView>
  );
}
