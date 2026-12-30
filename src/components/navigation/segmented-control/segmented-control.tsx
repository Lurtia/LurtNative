import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  Pressable,
  View,
  type LayoutChangeEvent,
  type PressableProps,
  type ViewProps,
} from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { textRuns } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePressState } from '../../forms/button/use-press-state';
import { Indicator } from '../internal/indicator';
import { appear, InkIcon, inkTransition } from '../internal/ink';
import { useIndicator } from '../internal/use-indicator';
import { useSelection } from '../internal/use-selection';

/** Segments are 24, 32 or 40px high. */
export type SegmentedControlSize = 'sm' | 'md' | 'lg';

interface SegmentedState {
  value: string | null;
  select: (value: string) => void;
  size: SegmentedControlSize;
  fullWidth: boolean;
  disabled: boolean;
  /** Nothing slides, so the selected segment paints itself. */
  reduced: boolean;
  measure: (value: string) => (event: LayoutChangeEvent) => void;
  /** Which segment is under a finger, for the fill below the indicator. */
  touch: (value: string, touched: boolean) => void;
  /** Says that a segment is there, until it calls what this returns. */
  join: (value: string, disabled: boolean) => () => void;
}

const SegmentedContext = createContext<SegmentedState | null>(null);

const sizes: Record<SegmentedControlSize, { box: string; text: string; slop: number }> = {
  sm: { box: 'min-h-6', text: 'text-label-sm', slop: 10 },
  md: { box: 'min-h-8', text: 'text-label-md', slop: 6 },
  lg: { box: 'min-h-10', text: 'text-label-lg', slop: 2 },
};

export interface SegmentedControlProps extends Omit<ViewProps, 'children'> {
  /** Added to the track's classes. */
  className?: string;
  /** The selected `value`, when controlled. `null` when none is. */
  value?: string | null;
  /** The `value` selected at first, when uncontrolled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** @default 'md' */
  size?: SegmentedControlSize;
  /** Fills its container and shares the width between the segments. @default false */
  fullWidth?: boolean;
  /** @default false */
  disabled?: boolean;
  /** `Segment`s. Name the control with `aria-label`. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * One of a few options: give it `value` or `defaultValue`. When the selected
 * segment is removed, the one before it is selected, and `onValueChange` says so.
 */
export function SegmentedControl({
  className,
  value: valueProp,
  defaultValue,
  onValueChange,
  size = 'md',
  fullWidth = false,
  disabled = false,
  children,
  ...props
}: SegmentedControlProps) {
  const [value, select] = useControllableState<string | null>(
    valueProp,
    defaultValue ?? null,
    onValueChange as ((next: string | null) => void) | undefined,
  );
  const { current, join, place: locate } = useSelection(value, select);
  const indicator = useIndicator(current);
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

  return (
    <SegmentedContext
      value={{
        value,
        select: (next) => {
          if (next !== value) select(next);
        },
        size,
        fullWidth,
        disabled,
        reduced,
        measure,
        touch,
        join,
      }}
    >
      <AnimatedView
        {...props}
        layout={layout()}
        accessibilityRole="radiogroup"
        className={cn(
          // 24px is a pill around one row, and stays a shape when the segments wrap.
          'rounded-control-lg bg-row p-1',
          fullWidth ? 'w-full' : 'max-w-full self-start',
          className,
        )}
      >
        <View className="flex-row flex-wrap gap-0.5">
          <Indicator style={highlight.style} className="rounded-control-md bg-row-hover" />
          {reduced ? null : (
            <Indicator
              testID="segmented-indicator"
              style={indicator.style}
              className="rounded-control-md bg-accent"
            />
          )}
          <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>
        </View>
      </AnimatedView>
    </SegmentedContext>
  );
}

export interface SegmentProps extends Omit<PressableProps, 'children' | 'style' | 'disabled'> {
  /** Added to the segment's classes. */
  className?: string;
  /** What selecting it sets. */
  value: string;
  /** A 16px icon before the label. A segment with no label needs `aria-label`. */
  icon?: ReactNode;
  /** @default false */
  disabled?: boolean;
  children?: ReactNode;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/** An option of a `SegmentedControl`. */
export function Segment({
  className,
  value,
  icon,
  disabled: own = false,
  children,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...props
}: SegmentProps) {
  const control = useContext(SegmentedContext);
  if (!control) throw new Error('Segment must be inside a SegmentedControl');
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const disabled = own || control.disabled;
  const active = control.value === value;
  const touched = (pressed || hovered) && !active && !disabled;
  const { touch, join } = control;
  useLayoutEffect(() => join(value, own), [join, value, own]);
  useEffect(() => {
    touch(value, touched);
    // One removed under a finger takes its fill with it.
    return () => touch(value, false);
  }, [touch, value, touched]);

  const sizing = sizes[control.size];
  const ink = active ? 'on-accent' : disabled ? 'disabled-text' : touched ? 'text' : 'text-muted';
  const inkClass = active
    ? 'text-on-accent'
    : disabled
      ? 'text-disabled-text'
      : touched
        ? 'text-text'
        : 'text-text-muted';

  return (
    <AnimatedView
      layout={layout()}
      entering={appear}
      exiting={fade('base').exiting}
      onLayout={control.measure(value)}
      // Segments that hug their label move to a new row before they shrink.
      className={control.fullWidth ? 'flex-1' : 'max-w-full'}
    >
      <Pressable
        hitSlop={{ top: sizing.slop, bottom: sizing.slop }}
        {...props}
        {...handlers}
        accessibilityRole="radio"
        accessibilityState={{ checked: active, disabled }}
        aria-checked={active}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={(event) => {
          onPress?.(event);
          control.select(value);
        }}
        className={cn(
          'flex-row items-center justify-center gap-1.5 rounded-control-md px-4 py-1',
          'web:outline-none web:focus-visible:shadow-focus-accent',
          sizing.box,
          className,
        )}
      >
        {control.reduced ? (
          <AnimatedView
            pointerEvents="none"
            className="absolute inset-0 rounded-control-md bg-accent"
            style={[{ opacity: active ? 1 : 0 }, stateTransition(['opacity'])]}
          />
        ) : null}
        {present(icon) ? (
          <InkIcon
            icon={icon as ReactElement}
            size={16}
            color={active ? 'text-muted' : ink}
            activeColor="on-accent"
            active={active}
          />
        ) : null}
        {textRuns(children).map((run, index) =>
          typeof run === 'string' ? (
            <AnimatedText
              key={`text-${index}`}
              className={cn('shrink text-center', sizing.text, inkClass)}
              style={[{ includeFontPadding: false }, inkTransition(active)]}
            >
              {run}
            </AnimatedText>
          ) : (
            run
          ),
        )}
      </Pressable>
    </AnimatedView>
  );
}
