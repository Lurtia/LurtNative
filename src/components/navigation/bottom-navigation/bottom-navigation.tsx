import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  type ReactElement,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  Pressable,
  View,
  type LayoutChangeEvent,
  type PressableProps,
  type ViewProps,
} from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition, usePresenceMotion } from '../../../lib/motion';
import { plainText, textRuns } from '../../../lib/plain-text';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Indicator } from '../internal/indicator';
import { appear, InkIcon, WeightText } from '../internal/ink';
import { useIndicator, type Box } from '../internal/use-indicator';
import { tabRole } from '../internal/tab-role';
import { useSelection } from '../internal/use-selection';
import { ActionIcon } from './action-icon';

/** A row of tiles, a compact dock of icons, or a quiet line. */
export type BottomNavigationVariant = 'tiles' | 'dock' | 'line';
/** The outer corners of the tile bar and its action. */
export type BottomNavigationShape = 'rounded' | 'full';

interface BarState {
  variant: BottomNavigationVariant;
  shape: BottomNavigationShape;
  value: string | undefined;
  select: (value: string) => void;
  /** Nothing slides, so the current destination paints itself. */
  reduced: boolean;
  measure: (value: string) => (event: LayoutChangeEvent) => void;
  touch: (value: string, touched: boolean) => void;
  /** Says that a destination is there, until it calls what this returns. */
  join: (value: string, disabled: boolean) => () => void;
}

const BarContext = createContext<BarState | null>(null);

/** The marker of the line variant, at the top of the destination. */
const marker = ({ x, y, width }: Box): Box => ({
  x: x + (width - 20) / 2,
  y,
  width: 20,
  height: 4,
});

export interface BottomNavigationProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** @default 'tiles' */
  variant?: BottomNavigationVariant;
  /** @default 'rounded' */
  shape?: BottomNavigationShape;
  /** The `value` of the current destination, when controlled. `''` when none is. */
  value?: string;
  /** The `value` of the destination that is current at first, when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A `BottomNavigationAction` beside the bar. */
  action?: ReactNode;
  /** `BottomNavigationItem`s, three to five of them. Give each a `key`. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The bar of an app's main destinations. It is named "Main": give `aria-label`
 * to translate that. The `line` variant belongs at the very bottom of the screen
 * and keeps clear of the home indicator; the other two float, so place them.
 * When the current destination is removed, the one before it takes over, and
 * `onValueChange` says so.
 */
export function BottomNavigation({
  className,
  variant = 'tiles',
  shape = 'rounded',
  value: valueProp,
  defaultValue,
  onValueChange,
  action,
  children,
  style,
  ...props
}: BottomNavigationProps) {
  const [value, select] = useControllableState<string | undefined>(
    valueProp,
    defaultValue,
    onValueChange as ((next: string | undefined) => void) | undefined,
  );
  const insets = useSafeAreaInsets();
  const line = variant === 'line';
  const tiles = variant === 'tiles';
  const items = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<BottomNavigationItemProps>[];
  // A value that no destination has, or none, hides the indicator.
  const { current, join, place: locate } = useSelection(value, select);
  const indicator = useIndicator(current, {
    duration: 'slow',
    shape: line ? marker : undefined,
  });
  const [touched, setTouched] = useState<string | null>(null);
  const highlight = useIndicator(touched, { glide: false });
  const { measure: place, reduced } = indicator;
  const { measure: mark } = highlight;
  const measure = useCallback(
    (key: string) => (event: LayoutChangeEvent) => {
      locate(key, event);
      place(key)(event);
      mark(key)(event);
    },
    [locate, place, mark],
  );
  const touch = useCallback((key: string, on: boolean) => {
    setTouched((now) => (on ? key : now === key ? null : now));
  }, []);
  const outer = shape === 'full' ? 'rounded-[30px]' : 'rounded-lg';

  const layers = (
    <>
      <Indicator
        style={highlight.style}
        className={cn(
          'bg-surface-pressed',
          tiles ? 'rounded-xs' : line ? 'rounded-md opacity-60' : 'rounded-control',
        )}
      />
      {reduced ? null : (
        <Indicator
          testID="bottom-navigation-indicator"
          style={indicator.style}
          className={cn('bg-accent', tiles ? 'rounded-xs' : 'rounded-control')}
        />
      )}
    </>
  );

  return (
    <BarContext value={{ variant, shape, value, select, reduced, measure, touch, join }}>
      <View
        aria-label="Main"
        {...props}
        accessibilityRole="tablist"
        style={style}
        className={cn(
          'flex-row items-center gap-2',
          line ? 'w-full' : 'max-w-full self-center',
          className,
        )}
      >
        <LayoutAnimationConfig skipEntering>
          <AnimatedView
            layout={layout()}
            className={cn(
              'min-w-0',
              tiles && cn('shrink shadow-soft-5', outer),
              variant === 'dock' && 'shrink rounded-control bg-surface-raised p-1.5 shadow-soft-5',
              line && 'min-h-20 flex-1 justify-center bg-surface-raised px-2 shadow-soft-5',
            )}
            style={
              line
                ? {
                    paddingBottom: Math.max(8, insets.bottom),
                    paddingLeft: 8 + insets.left,
                    paddingRight: 8 + insets.right,
                  }
                : undefined
            }
          >
            {tiles ? (
              // Clips the fills and the sliding tile to the outer corners, so
              // they take the shape of whichever end they reach.
              <AnimatedView
                layout={layout()}
                aria-hidden
                pointerEvents="none"
                className={cn('absolute inset-0 overflow-hidden', outer)}
              >
                <View className="flex-row gap-0.5">
                  {items.map((item) => (
                    <AnimatedView
                      key={item.key}
                      layout={layout()}
                      entering={appear}
                      exiting={fade('base').exiting}
                      className="h-15 w-20 shrink rounded-xs bg-surface-raised"
                    />
                  ))}
                </View>
                {layers}
              </AnimatedView>
            ) : null}
            <View
              className={cn(
                'flex-row',
                tiles && 'gap-0.5',
                variant === 'dock' && 'gap-1',
                // Line destinations spread out, and keep together on a wide screen.
                line && 'w-full max-w-[640px] justify-between self-center',
              )}
            >
              {tiles ? null : layers}
              {items}
            </View>
          </AnimatedView>
          {action ? <ActionSlot>{action}</ActionSlot> : null}
        </LayoutAnimationConfig>
      </View>
    </BarContext>
  );
}

function ActionSlot({ children }: { children: ReactNode }) {
  const motion = usePresenceMotion({ scale: 0.8, enter: 'base', exit: 'quick' });
  return (
    <AnimatedView
      layout={layout()}
      entering={motion.entering}
      exiting={motion.exiting}
      className="shrink-0"
    >
      {children}
    </AnimatedView>
  );
}

export interface BottomNavigationItemProps extends Omit<
  PressableProps,
  'children' | 'style' | 'disabled'
> {
  /** Added to the button. */
  className?: string;
  /** 20px in tiles, 22px in the dock and the line. */
  icon: ReactNode;
  /** The label, which is also the accessible name. The dock does not show it. */
  children?: ReactNode;
  /**
   * Matches the bar's `value`. Set it where the label changes, such as one with a
   * count in it.
   * @default the label if it is one string, else `aria-label`
   */
  value?: string;
  /** @default false */
  disabled?: boolean;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A destination of a `BottomNavigation`. */
export function BottomNavigationItem({
  className,
  icon,
  value,
  children,
  disabled = false,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  ...props
}: BottomNavigationItemProps) {
  const bar = useContext(BarContext);
  if (!bar) throw new Error('BottomNavigationItem must be inside a BottomNavigation');
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const id = useId();
  // A label put together from parts, such as `Inbox {count}`, changes with them,
  // so it cannot tell the destination apart. Neither can no label at all.
  const key = value ?? (typeof children === 'string' ? children : (ariaLabel ?? id));
  const active = bar.value === key;
  const touched = (pressed || hovered) && !active && !disabled;
  const { touch, join, variant } = bar;
  useLayoutEffect(() => join(key, disabled), [join, key, disabled]);
  useEffect(() => {
    touch(key, touched);
    // One removed under a finger takes its fill with it.
    return () => touch(key, false);
  }, [touch, key, touched]);
  const line = variant === 'line';
  const dock = variant === 'dock';

  const ink = disabled ? 'disabled-text' : line ? 'text-subtle' : touched ? 'text' : 'text-muted';
  const activeInk = line ? 'text' : 'on-accent';
  const size = variant === 'tiles' ? 20 : 22;
  const text = plainText(children);
  const label = (content: string) => (
    <WeightText
      active={active}
      duration="slow"
      // The items share the width of a phone, so larger text would be cut off.
      maxFontSizeMultiplier={1.2}
      className={cn(
        'text-body-2xs-medium leading-[13px]',
        line ? 'text-text-subtle' : touched ? 'text-text' : 'text-text-muted',
        disabled && 'text-disabled-text',
      )}
      activeClassName={cn(
        'text-body-2xs-semibold leading-[13px]',
        line ? 'text-text' : 'text-on-accent',
      )}
    >
      {content}
    </WeightText>
  );

  return (
    <AnimatedView
      layout={layout()}
      entering={appear}
      exiting={fade('base').exiting}
      onLayout={bar.measure(key)}
      className={cn(!dock && 'w-20 shrink')}
    >
      <Pressable
        {...props}
        {...handlers}
        accessibilityRole={tabRole}
        accessibilityLabel={ariaLabel ?? text}
        accessibilityState={{ selected: active, disabled }}
        aria-selected={active}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={(event) => {
          onPress?.(event);
          if (!active) bar.select(key);
        }}
        className={cn(
          'items-center gap-1 web:outline-none web:focus-visible:shadow-focus-accent',
          variant === 'tiles' && 'min-h-15 justify-center rounded-xs py-1',
          dock && 'size-12 justify-center rounded-control',
          line && 'rounded-md',
          className,
        )}
      >
        {bar.reduced && !line ? (
          <AnimatedView
            pointerEvents="none"
            className={cn('absolute inset-0 bg-accent', dock ? 'rounded-control' : 'rounded-xs')}
            style={[{ opacity: active ? 1 : 0 }, stateTransition(['opacity'])]}
          />
        ) : null}
        {line ? (
          <>
            <AnimatedView
              className={cn('h-1 w-5 rounded-full', bar.reduced && 'bg-accent')}
              style={
                bar.reduced
                  ? [{ opacity: active ? 1 : 0 }, stateTransition(['opacity'])]
                  : undefined
              }
            />
            <View className="size-1" />
          </>
        ) : null}
        <InkIcon
          icon={icon}
          size={size}
          color={ink}
          activeColor={activeInk}
          active={active}
          duration="slow"
        />
        {dock ? null : text !== undefined ? (
          <View className="max-w-full px-0.5">{label(text)}</View>
        ) : (
          <View className="max-w-full flex-row items-center justify-center gap-1 px-0.5">
            {textRuns(children).map((run, index) =>
              typeof run === 'string' ? (
                <View key={`text-${index}`} className="shrink">
                  {label(run)}
                </View>
              ) : (
                run
              ),
            )}
          </View>
        )}
      </Pressable>
    </AnimatedView>
  );
}

export interface BottomNavigationActionProps extends Omit<
  PressableProps,
  'children' | 'style' | 'disabled'
> {
  /** Added to the button. */
  className?: string;
  /** The name of the button: it shows an icon only. */
  'aria-label': string;
  /** A 24px icon. */
  children: ReactNode;
  /** @default false */
  disabled?: boolean;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The one main action beside the bar. When its name changes, as from one screen
 * to the next, the old icon scales out and the new one scales in.
 */
export function BottomNavigationAction({
  className,
  children,
  disabled = false,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  'aria-label': ariaLabel,
  ...props
}: BottomNavigationActionProps) {
  const bar = useContext(BarContext);
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const color = useColor(disabled ? 'disabled-text' : 'bg');

  return (
    <AnimatedPressable
      {...props}
      {...handlers}
      accessibilityRole="button"
      accessibilityLabel={ariaLabel}
      accessibilityState={{ disabled }}
      aria-disabled={disabled}
      disabled={disabled}
      className={cn(
        'h-15 items-center justify-center web:outline-none web:focus-visible:shadow-focus-accent',
        bar?.shape === 'full' ? 'w-15 rounded-control' : 'w-19 rounded-lg',
        disabled
          ? 'bg-disabled-bg'
          : cn('shadow-soft-5', pressed || hovered ? 'bg-text-muted' : 'bg-text'),
        className,
      )}
      style={[stateTransition(['backgroundColor'], pressed), props.style]}
    >
      <View className="size-6">
        <ActionIcon name={ariaLabel}>{renderIcon(children, { size: 24, color })}</ActionIcon>
      </View>
    </AnimatedPressable>
  );
}
