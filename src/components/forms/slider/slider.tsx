import { useEffect, useRef, useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { I18nManager, View, type ViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { movement, stateTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { Text } from '../../typography/text';
import { useFieldControl } from '../field/field-context';
import { fieldHint, FieldFrame, type FieldProps } from '../field/field-frame';
import { fieldLabel } from '../field/field-styles';
import { fraction, moved, nearest, snap, type Scale } from './slider-math';

export type SliderValue = number | readonly number[];

export interface SliderProps<Picked extends SliderValue = number>
  extends Omit<ViewProps, 'children'>, Pick<FieldProps, 'label' | 'helper' | 'error'> {
  /** Goes on the outermost element. */
  style?: StyleProp<ViewStyle>;
  /** The track and what is over it. */
  ref?: Ref<ComponentRef<typeof View>>;
  /** Goes on the outermost element. */
  className?: string;
  /** A number, or `[from, to]` for a range. */
  value?: Picked;
  /** @default min */
  defaultValue?: Picked;
  /** Runs while a thumb moves. */
  onValueChange?: (value: Picked) => void;
  /** Runs when it is let go. */
  onValueCommitted?: (value: Picked) => void;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 1 */
  step?: number;
  /** The value beside the label. @default false */
  showValue?: boolean;
  /** How a value is written and read out. */
  formatValue?: (value: number) => string;
  /** Marks under the track, spread from end to end. */
  scale?: readonly ReactNode[];
  /** Names of the two thumbs of a range. @default ['Minimum', 'Maximum'] */
  thumbLabels?: readonly [string, string];
  /** @default false */
  disabled?: boolean;
}

/** Half the knob: the ends of its travel are this far in. */
const inset = 10;
/** With more steps than this, a dragged thumb follows the finger, not the steps. */
const fewSteps = 20;

function Thumb({
  at,
  width,
  held,
  disabled,
  invalid,
  ...props
}: ViewProps & {
  at: SharedValue<number>;
  width: SharedValue<number>;
  held: boolean;
  disabled: boolean;
  invalid: boolean;
}) {
  const reduced = useReducedMotion();
  const rtl = I18nManager.isRTL ? -1 : 1;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: rtl * (at.value * Math.max(0, width.value - inset * 2) - 4) }],
  }));

  return (
    <AnimatedView
      accessible
      accessibilityRole="adjustable"
      {...props}
      className="absolute start-0 top-0 size-7 items-center justify-center"
      style={style}
    >
      <AnimatedView
        className="absolute size-9 rounded-full bg-accent"
        style={[
          { opacity: held ? 0.18 : 0, transform: [{ scale: held || reduced ? 1 : 0.75 }] },
          stateTransition(['opacity', 'transform']),
        ]}
      />
      <AnimatedView
        className={cn(
          'size-5 rounded-full border-2 shadow-soft-2',
          disabled
            ? 'border-disabled-text bg-disabled-bg shadow-none'
            : invalid
              ? 'border-danger bg-key'
              : 'border-accent bg-key',
        )}
        style={stateTransition(['borderColor', 'backgroundColor'])}
      />
    </AnimatedView>
  );
}

/** Picks a number, or a range, by dragging along a track. */
export function Slider<Picked extends SliderValue = number>({
  className,
  style,
  label,
  helper,
  error,
  showValue = false,
  formatValue = String,
  scale,
  thumbLabels = ['Minimum', 'Maximum'],
  min = 0,
  max = 100,
  step = 1,
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommitted,
  disabled: disabledProp = false,
  'aria-label': ariaLabel,
  testID = 'slider',
  ...props
}: SliderProps<Picked>) {
  const [value, setValue] = useControllableState<Picked>(
    valueProp,
    (defaultValue ?? min) as Picked,
    onValueChange,
  );
  const range = Array.isArray(value);
  const scaleOf: Scale = { min, max, step };
  const values = (range ? (value as readonly number[]) : [value as number]).map((entry) =>
    Math.min(max, Math.max(min, entry)),
  );
  const control = useFieldControl({
    name: ariaLabel ?? readText(label),
    hint: fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
  });
  const { disabled, invalid } = control;

  const [held, setHeld] = useState<number | null>(null);
  const [releases, setReleases] = useState(0);
  const width = useSharedValue(0);
  const first = useSharedValue(fraction(values[0]!, scaleOf));
  const second = useSharedValue(fraction(values[1] ?? values[0]!, scaleOf));
  const spots = [first, second];
  const continuous = (max - min) / step > fewSteps;
  // The drag as it goes; the props may lag behind the finger.
  // With both thumbs on one spot, the way the finger goes picks between them.
  const drag = useRef<{ thumb: number; values: number[]; stacked: boolean } | null>(null);

  const targets = values.map((entry) => fraction(entry, scaleOf));
  useEffect(() => {
    targets.forEach((target, index) => {
      // A dragged thumb that follows the finger is already there.
      if (drag.current?.thumb === index && continuous) return;
      spots[index]!.set(withTiming(target, movement('quick')));
    });
    // A release settles it on its value, also where the app has refused the new one.
  }, [targets.join(), releases]); // eslint-disable-line react-hooks/exhaustive-deps

  const emit = (next: number[]) => (range ? next : next[0]!) as Picked;
  const valueAt = (x: number) => {
    const travel = Math.max(1, width.value - inset * 2);
    const along = I18nManager.isRTL ? width.value - x : x;
    const at = Math.min(1, Math.max(0, (along - inset) / travel));
    return { at, value: snap(min + at * (max - min), scaleOf) };
  };

  const move = (x: number, follow = true) => {
    const current = drag.current;
    if (!current) return;
    const to = valueAt(x);
    if (current.stacked && to.value !== current.values[0]) {
      current.stacked = false;
      current.thumb = to.value > current.values[0]! ? 1 : 0;
      setHeld(current.thumb);
    }
    const next = moved(current.values, current.thumb, to.value);
    if (follow && continuous) {
      const low = current.thumb > 0 ? fraction(next[0]!, scaleOf) : 0;
      const high = current.thumb === 0 && range ? fraction(next[1]!, scaleOf) : 1;
      spots[current.thumb]!.set(Math.min(high, Math.max(low, to.at)));
    }
    if (next[current.thumb] !== current.values[current.thumb]) {
      current.values = next;
      setValue(emit(next));
    }
  };
  const start = (x: number) => {
    const to = valueAt(x);
    drag.current = {
      thumb: nearest(values, to.value),
      values,
      stacked: range && values[0] === values[1],
    };
    setHeld(drag.current.thumb);
  };
  const end = () => {
    const current = drag.current;
    drag.current = null;
    setHeld(null);
    if (!current) return;
    setReleases((count) => count + 1);
    onValueCommitted?.(emit(current.values));
  };

  // The callbacks run on touches, not while rendering, which the rule cannot
  // tell of a method of the builder.
  /* eslint-disable react-hooks/refs */
  const pan = Gesture.Pan()
    .withTestId(`${testID}-pan`)
    .enabled(!disabled)
    .runOnJS(true)
    // Across it drags; up and down it lets the screen scroll.
    .activeOffsetX([-6, 6])
    .failOffsetY([-12, 12])
    .onStart((event) => {
      start(event.x - event.translationX);
      move(event.x);
    })
    .onUpdate((event) => move(event.x))
    .onFinalize(() => end());
  const tap = Gesture.Tap()
    .withTestId(`${testID}-tap`)
    .enabled(!disabled)
    .runOnJS(true)
    .onEnd((event, success) => {
      if (!success) return;
      start(event.x);
      // The thumb is somewhere else, so it eases there.
      move(event.x, false);
      end();
    });
  const gesture = Gesture.Race(pan, tap);
  /* eslint-enable react-hooks/refs */

  const adjust = (thumb: number, direction: number) => {
    const next = moved(values, thumb, snap(values[thumb]! + direction * step, scaleOf));
    if (next[thumb] === values[thumb]) return;
    setValue(emit(next));
    onValueCommitted?.(emit(next));
  };

  const filled = useAnimatedStyle(() => {
    const travel = Math.max(0, width.value - inset * 2);
    const from = range ? inset + first.value * travel : 0;
    const to = inset + (range ? second.value : first.value) * travel;
    return { start: from, width: width.value === 0 ? 0 : Math.max(0, to - from) };
  });

  return (
    <FieldFrame
      className={className}
      style={style}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <View testID={testID} {...props}>
        {present(label) || showValue ? (
          <View
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className="mb-1.5 flex-row items-baseline gap-2"
          >
            {present(label) ? (
              <Text
                size="sm"
                tone={disabled ? 'disabled' : 'default'}
                className={cn(fieldLabel, 'mb-0 min-w-0 shrink')}
              >
                {label}
              </Text>
            ) : null}
            {showValue ? (
              <Text
                size="sm"
                tone={disabled ? 'disabled' : 'muted'}
                className="ms-auto text-label-sm"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {values.map(formatValue).join(' – ')}
              </Text>
            ) : null}
          </View>
        ) : null}
        <GestureDetector gesture={gesture}>
          {/* As high as a finger needs; the track is drawn in its middle. */}
          <View
            testID={`${testID}-track`}
            collapsable={false}
            className="h-11 justify-center web:pointer-fine:h-7"
            onLayout={(event) => {
              width.value = event.nativeEvent.layout.width;
            }}
          >
            <View className="h-7 justify-center">
              <View className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-soft">
                <AnimatedView
                  className={cn(
                    'absolute top-0 bottom-0 rounded-full',
                    disabled ? 'bg-disabled-text' : invalid ? 'bg-danger' : 'bg-accent',
                  )}
                  style={[filled, stateTransition(['backgroundColor'])]}
                />
              </View>
              {values.map((entry, index) => {
                const name = range
                  ? [control.label, thumbLabels[index]].filter(Boolean).join(', ')
                  : control.label;
                return (
                  <Thumb
                    key={index}
                    at={spots[index]!}
                    width={width}
                    held={held === index}
                    disabled={disabled}
                    invalid={invalid}
                    aria-label={name}
                    accessibilityHint={control.hint}
                    accessibilityState={{ disabled }}
                    aria-disabled={disabled}
                    accessibilityValue={{ min, max, now: entry, text: formatValue(entry) }}
                    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                    onAccessibilityAction={(event) => {
                      if (disabled) return;
                      adjust(index, event.nativeEvent.actionName === 'increment' ? 1 : -1);
                    }}
                  />
                );
              })}
            </View>
          </View>
        </GestureDetector>
        {scale?.length ? (
          <View
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            className="flex-row justify-between gap-2"
          >
            {scale.map((mark, index) => (
              <Text key={index} size="xs" tone={disabled ? 'disabled' : 'muted'}>
                {mark}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
    </FieldFrame>
  );
}
