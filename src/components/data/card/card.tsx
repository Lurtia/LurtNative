import { createContext, useContext, type ReactNode, type Ref, type ComponentRef } from 'react';
import {
  View,
  type PressableProps,
  type Text as NativeText,
  type TextProps,
  type ViewProps,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedPressable } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';
import { usePressState } from '../../forms/button/use-press-state';
import { Heading, Text } from '../../typography/text';
import { cardVariants } from './card-variants';

/** The Figma "Type" of a card. */
export type CardVariant = 'elevated' | 'soft' | 'outlined' | 'flat';

// Inside a pressable card the title is part of the button's name, not a header.
const InButtonContext = createContext(false);
// How many cards are around this one.
const DepthContext = createContext(0);
// A card in a card takes the next corner down, so the two stay concentric when
// the outer one is padded with `p-surface`.
const nestedCorners = ['', 'rounded-lg', 'rounded-md'];

const pressedLooks: Record<CardVariant, string> = {
  elevated: 'shadow-elevation-1',
  soft: 'shadow-soft-3',
  outlined: 'border-line-input bg-surface-hover',
  flat: 'bg-neutral-soft',
};
const hoveredLooks: Record<CardVariant, string> = {
  elevated: 'shadow-elevation-4',
  soft: 'shadow-soft-5',
  outlined: 'border-line-input',
  flat: 'bg-surface-pressed',
};

/** Besides these, takes every prop of a `View`, and of a `Pressable` when interactive. */
export interface CardProps
  extends Omit<PressableProps, 'children' | 'disabled' | 'style'>, Pick<ViewProps, 'style'> {
  className?: string;
  /** @default 'elevated' */
  variant?: CardVariant;
  /**
   * Makes the whole card one button, with press states. Do not put other
   * controls inside it.
   * @default false
   */
  interactive?: boolean;
  /**
   * Disables an interactive card.
   * @default false
   */
  disabled?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A plain surface, unless it is `interactive`. */
export function Card({
  className,
  variant = 'elevated',
  interactive = false,
  disabled = false,
  children,
  style,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  onPress,
  onLongPress,
  ...props
}: CardProps) {
  const depth = useContext(DepthContext);
  const reduced = useReducedMotion();
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const classes = cn(
    cardVariants({ variant }),
    nestedCorners[Math.min(depth, nestedCorners.length - 1)],
    interactive && !disabled && hovered && hoveredLooks[variant],
    interactive && !disabled && pressed && pressedLooks[variant],
    interactive && 'web:outline-none web:focus-visible:shadow-focus-accent',
    interactive && disabled && 'opacity-45',
    className,
  );

  return (
    <InButtonContext value={interactive}>
      <DepthContext value={depth + 1}>
        {interactive ? (
          <AnimatedPressable
            accessibilityRole="button"
            {...(props as PressableProps)}
            {...handlers}
            onPress={onPress}
            onLongPress={onLongPress}
            disabled={disabled}
            accessibilityState={{ disabled }}
            aria-disabled={disabled}
            className={classes}
            style={[
              { transform: [{ scale: pressed && !reduced ? 0.99 : 1 }] },
              stateTransition(
                ['backgroundColor', 'borderColor', 'boxShadow', ...(reduced ? [] : ['transform'])],
                pressed,
              ),
              style,
            ]}
          >
            {children}
          </AnimatedPressable>
        ) : (
          <View {...(props as ViewProps)} className={classes} style={style}>
            {children}
          </View>
        )}
      </DepthContext>
    </InButtonContext>
  );
}

type CardTextProps = TextProps & { className?: string; ref?: Ref<ComponentRef<typeof NativeText>> };

/** The heading of a card. */
export function CardTitle({ className, ...props }: CardTextProps) {
  const inButton = useContext(InButtonContext);
  return (
    <Heading
      level="h5"
      accessibilityRole={inButton ? 'text' : 'header'}
      className={className}
      {...props}
    />
  );
}

/** Muted text under the title. */
export function CardDescription({ className, ...props }: CardTextProps) {
  return <Text size="md" tone="muted" className={className} {...props} />;
}

/** The action row. Put buttons in it, but not in an interactive card. */
export function CardActions({
  className,
  ...props
}: ViewProps & { className?: string; ref?: Ref<ComponentRef<typeof View>> }) {
  return (
    <View {...props} className={cn('flex-row flex-wrap items-center gap-2 pt-2', className)} />
  );
}
