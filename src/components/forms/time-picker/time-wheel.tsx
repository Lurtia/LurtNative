import { useEffect, useRef, useState } from 'react';
import { View, type NativeScrollEvent, type ScrollViewInstance } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Text } from '../../typography/text';

/** The height of one row, and of the wheel. */
const row = 36;
const height = 188;
const space = (height - row) / 2;
const pill = 44;
/** Copies of the values, so that the wheel goes round. */
const rounds = 5;

export interface WheelItem {
  value: number;
  label: string;
  disabled: boolean;
}

function Row({
  index,
  offset,
  label,
  disabled,
  chosen,
  onPress,
}: {
  index: number;
  offset: SharedValue<number>;
  label: string;
  disabled: boolean;
  /** The white copy inside the pill. */
  chosen: boolean;
  onPress?: () => void;
}) {
  const reduced = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const away = Math.abs(offset.value / row - index);
    return {
      opacity: interpolate(away, [0, 1, 2, 3], [1, 0.9, 0.6, 0.3], 'clamp'),
      transform: [{ scale: reduced ? 1 : interpolate(away, [0, 1, 2], [1.15, 1, 0.85], 'clamp') }],
    };
  });
  return (
    <Animated.View style={[{ height: row }, style]} className="items-center justify-center">
      <Text
        size="lg"
        onPress={onPress}
        suppressHighlighting
        className={cn(
          'text-label-lg',
          chosen ? 'text-on-accent' : disabled ? 'text-disabled-text' : 'text-text-muted',
        )}
        style={{ fontVariant: ['tabular-nums'] }}
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

/**
 * One turning column: hours, minutes or AM and PM. The value in the pill is the
 * picked one.
 */
export function WheelColumn({
  items,
  value,
  onChange,
  label,
  loop = true,
  disabled = false,
  edge,
}: {
  items: WheelItem[];
  value: number;
  onChange: (value: number) => void;
  label: string;
  loop?: boolean;
  disabled?: boolean;
  /** Which end of the pill this column draws. */
  edge?: 'start' | 'end';
}) {
  const scroll = useRef<ScrollViewInstance>(null);
  const count = items.length;
  const copies = loop ? rounds : 1;
  const middle = loop ? Math.floor(rounds / 2) * count : 0;
  const found = items.findIndex((item) => item.value === value);
  const at = middle + Math.max(0, found);
  const offset = useSharedValue(at * row);
  // Where the wheel rests, to tell a move of ours from one of the finger.
  const resting = useRef(at);
  const [start] = useState(() => ({ x: 0, y: at * row }));
  // Counts the values offered, so that one that was not taken is turned back from.
  const [offered, setOffered] = useState(0);
  const offer = (next: number) => {
    setOffered((count) => count + 1);
    onChange(next);
  };

  const goTo = (index: number, animated: boolean) => {
    resting.current = index;
    scroll.current?.scrollTo({ y: index * row, animated });
  };

  useEffect(() => {
    if (found < 0) return;
    if (resting.current % count !== found) goTo(middle + found, true);
  }, [found, count, middle, offered]);

  const settle = (y: number) => {
    const index = Math.max(0, Math.min(count * copies - 1, Math.round(y / row)));
    let item = items[index % count]!;
    let target = index;
    if (item.disabled) {
      // The nearest one that may be picked, either way round.
      for (let step = 1; step < count && item.disabled; step++) {
        for (const next of [index + step, index - step]) {
          const candidate = items[((next % count) + count) % count]!;
          if (!candidate.disabled) {
            item = candidate;
            target = next;
            break;
          }
        }
      }
    }
    if (target !== index) goTo(target, true);
    else {
      resting.current = index;
      // Back to the middle copy, which looks the same, to have room both ways.
      if (loop && (index < count || index >= count * (copies - 1))) {
        goTo(middle + (index % count), false);
      }
    }
    if (item.value !== value) offer(item.value);
  };

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event: NativeScrollEvent) => {
      offset.value = event.contentOffset.y;
    },
    onMomentumEnd: (event: NativeScrollEvent) => {
      scheduleOnRN(settle, event.contentOffset.y);
    },
  });
  const copied = useAnimatedStyle(() => ({
    transform: [{ translateY: (pill - row) / 2 - offset.value }],
  }));

  const step = (direction: 1 | -1) => {
    for (let n = 1; n <= count; n++) {
      const next = items[(((found + direction * n) % count) + count) % count]!;
      if (!next.disabled) {
        onChange(next.value);
        return;
      }
    }
  };

  const rows = (chosen: boolean) =>
    Array.from({ length: count * copies }, (_, index) => {
      const item = items[index % count]!;
      return (
        <Row
          key={index}
          index={index}
          offset={offset}
          label={item.label}
          disabled={item.disabled}
          chosen={chosen}
          {...(!chosen &&
            !item.disabled &&
            !disabled && {
              onPress: () => {
                goTo(index, true);
                if (item.value !== value) offer(item.value);
              },
            })}
        />
      );
    });

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      aria-label={label}
      accessibilityValue={{ text: items[found]?.label ?? '' }}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => {
        if (!disabled) step(event.nativeEvent.actionName === 'increment' ? 1 : -1);
      }}
      className="flex-1"
      style={{ height }}
    >
      <Animated.ScrollView
        ref={scroll}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        nestedScrollEnabled
        scrollEnabled={!disabled}
        showsVerticalScrollIndicator={false}
        // One offset for each row: with an interval, Android rounds the height of a
        // row to whole pixels and drifts further from it with every row.
        snapToOffsets={Array.from({ length: count * copies }, (_, index) => index * row)}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        // A drag that ends without a fling has no momentum to end.
        onScrollEndDrag={(event) => {
          const { velocity, contentOffset } = event.nativeEvent;
          if (!velocity || Math.abs(velocity.y) < 0.05) settle(contentOffset.y);
        }}
        contentOffset={start}
        contentContainerStyle={{ paddingVertical: space }}
      >
        {rows(false)}
      </Animated.ScrollView>
      {/* The pill shows the same rows again, in white, moved as far. */}
      <View
        pointerEvents="none"
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        className={cn(
          'absolute inset-x-0 overflow-hidden',
          disabled ? 'bg-disabled-text' : 'bg-accent',
          edge === 'start' && 'rounded-s-control',
          edge === 'end' && 'rounded-e-control',
        )}
        style={{ top: (height - pill) / 2, height: pill }}
      >
        <AnimatedView style={copied}>{rows(true)}</AnimatedView>
      </View>
    </View>
  );
}

/** The colon between the hours and the minutes, drawn on every row. */
export function WheelColon({ disabled }: { disabled: boolean }) {
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className="w-4 items-center justify-center"
      style={{ height }}
    >
      {[-2, -1, 1, 2].map((at) => (
        <Text
          key={at}
          size="sm"
          tone="subtle"
          className="absolute"
          style={{ top: (height - 20) / 2 + at * row }}
        >
          :
        </Text>
      ))}
      <View
        className={cn(
          'absolute inset-x-0 items-center justify-center',
          disabled ? 'bg-disabled-text' : 'bg-accent',
        )}
        style={{ height: pill }}
      >
        <Text size="lg" className="text-label-lg text-on-accent">
          :
        </Text>
      </View>
    </View>
  );
}
