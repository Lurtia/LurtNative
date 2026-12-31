import { useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { View, type PressableProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { moveTransition, stateTransition } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { buttonLooks } from '../../forms/button/button-styles';
import { usePressState } from '../../forms/button/use-press-state';
import { Text } from '../../typography/text';

/** 48 or 56 points high. */
export type FloatingActionButtonSize = 'md' | 'lg';

/** Which bottom corner it floats in, or the middle. */
export type FloatingActionButtonPlacement = 'start' | 'center' | 'end';

export interface FloatingActionButtonProps extends Omit<PressableProps, 'children'> {
  className?: string;
  /** The name of the button. Needed without a `label`. */
  'aria-label'?: string;
  /** The icon. It takes the size and colour of the button. */
  icon: ReactNode;
  /** Words beside the icon. */
  label?: string;
  /** Whether the words show; turn it off while the page scrolls. @default true */
  extended?: boolean;
  /** It grows in and shrinks away. @default true */
  shown?: boolean;
  /** @default 'lg' */
  size?: FloatingActionButtonSize;
  /** @default 'primary' */
  variant?: 'primary' | 'secondary';
  /** @default 'end' */
  placement?: FloatingActionButtonPlacement;
  /** More room under it, such as the height of a `BottomNavigation`. @default 0 */
  bottomOffset?: number;
  /** Keep clear of the home indicator. @default true */
  safeArea?: boolean;
  ref?: Ref<ComponentRef<typeof View>>;
}

const sizes = {
  md: { height: 48, icon: 20 },
  lg: { height: 56, icon: 24 },
} as const;

const placements: Record<FloatingActionButtonPlacement, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
};

const boxProperties = ['backgroundColor', 'boxShadow', 'transform'];

/**
 * The one action a screen is for, floating over it in a corner. Put it last in
 * the screen, so that it lies over what scrolls.
 */
export function FloatingActionButton({
  className,
  icon,
  label,
  extended = true,
  shown = true,
  size = 'lg',
  variant = 'primary',
  placement = 'end',
  bottomOffset = 0,
  safeArea = true,
  disabled,
  style,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  accessibilityState,
  ...props
}: FloatingActionButtonProps) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  // Expo's types have `hovered` in it and React Native's do not.
  const state = { pressed, hovered };
  const looks = buttonLooks[variant];
  const look = disabled
    ? looks.disabled
    : pressed
      ? looks.pressed
      : hovered
        ? looks.hover
        : looks.rest;
  const ink = useColor(look.ink);
  const sizing = sizes[size];
  // How wide the words are, so that the button can open and close around them.
  const [words, setWords] = useState<number>();
  const open = label !== undefined && extended;
  const inset = (sizing.height - sizing.icon) / 2;

  return (
    <View
      pointerEvents="box-none"
      className={cn('absolute inset-x-0 bottom-0', placements[placement])}
      style={{
        paddingBottom: (safeArea ? insets.bottom : 0) + 16 + bottomOffset,
        paddingLeft: (safeArea ? insets.left : 0) + 16,
        paddingRight: (safeArea ? insets.right : 0) + 16,
      }}
    >
      <AnimatedView
        pointerEvents={shown ? 'auto' : 'none'}
        aria-hidden={!shown}
        accessibilityElementsHidden={!shown}
        importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
        className="rounded-control shadow-soft-5"
        style={[
          { opacity: shown ? 1 : 0, transform: [{ scale: shown || reduced ? 1 : 0.6 }] },
          moveTransition(['transform'], 'base', reduced),
          stateTransition(['opacity']),
        ]}
      >
        <AnimatedPressable
          accessibilityRole="button"
          aria-label={label}
          {...props}
          {...handlers}
          disabled={disabled}
          accessibilityState={{ ...accessibilityState, disabled: !!disabled }}
          className={cn(
            'flex-row items-center overflow-hidden rounded-control web:outline-none',
            look.box,
            looks.focus,
            className,
          )}
          style={[
            {
              height: sizing.height,
              minWidth: sizing.height,
              paddingStart: inset,
              transform: [{ scale: pressed && !reduced ? 0.96 : 1 }],
            },
            stateTransition(boxProperties, pressed),
            // An animated component takes no function, so it is called here.
            typeof style === 'function' ? style(state) : style,
          ]}
        >
          {renderIcon(icon, { size: sizing.icon, color: ink })}
          {label !== undefined && (
            <>
              {/* Measured apart from the box that narrows around the words. */}
              <View
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                className="absolute w-[600px] flex-row opacity-0"
              >
                <View
                  className="ps-2 pe-1"
                  onLayout={(event) => setWords(Math.ceil(event.nativeEvent.layout.width))}
                >
                  <Text size="sm" weight="semibold" numberOfLines={1} maxFontSizeMultiplier={1.4}>
                    {label}
                  </Text>
                </View>
              </View>
              <AnimatedView
                className="overflow-hidden"
                style={[
                  { width: open ? words : 0, opacity: open ? 1 : 0 },
                  words !== undefined && moveTransition(['width', 'opacity'], 'base', reduced),
                ]}
              >
                <View className="ps-2 pe-1" style={{ width: words }}>
                  <Text
                    size="sm"
                    weight="semibold"
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.4}
                    style={{ color: ink, includeFontPadding: false }}
                  >
                    {label}
                  </Text>
                </View>
              </AnimatedView>
            </>
          )}
          <View style={{ width: inset }} />
        </AnimatedPressable>
      </AnimatedView>
    </View>
  );
}
