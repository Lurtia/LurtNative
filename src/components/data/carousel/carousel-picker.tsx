import { useEffect, useMemo, useRef, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import {
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { stateTransition } from '../../../lib/motion';
import { usePresenceList } from '../../../lib/use-presence-list';
import { useColor } from '../../../theme/use-theme';

/**
 * Keys in a row, each growing in and folding away by itself. The gap between two
 * goes with the one after it.
 */
function Growing({
  keys,
  gap,
  render,
}: {
  keys: readonly string[];
  gap: number;
  render: (key: string, index: number) => ReactNode;
}) {
  const joined = keys.join('\n');
  const items = useMemo(() => (joined ? joined.split('\n') : []), [joined]);
  const { entries, exited, entered } = usePresenceList(items, (key) => key);
  return entries.map((entry) => {
    const at = items.indexOf(entry.key);
    return (
      <Collapse
        horizontal
        key={entry.key}
        open={entry.present}
        appear={entry.fresh}
        onOpened={() => entered(entry.key)}
        onClosed={() => exited(entry.key)}
      >
        <View style={{ paddingStart: at === 0 ? 0 : gap }}>{render(entry.key, at)}</View>
      </Collapse>
    );
  });
}

function Mark({
  kind,
  index,
  progress,
}: {
  kind: 'dots' | 'bars';
  index: number;
  progress: SharedValue<number>;
}) {
  const accent = useColor('accent');
  const rest = useColor('neutral-soft');
  const dots = kind === 'dots';
  // It follows the finger: full on its slide, at rest a slide away.
  const style = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(progress.value - index));
    return {
      width: dots ? 8 + 16 * near : 32,
      backgroundColor: interpolateColor(near, [0, 1], [rest, accent]),
    };
  });
  return <AnimatedView className={cn('rounded-full', dots ? 'h-2' : 'h-1')} style={style} />;
}

/** Dots and bars. With no `onPick` they only show where one is. */
export function CarouselMarks({
  kind,
  keys,
  index,
  progress,
  label,
  goToLabel,
  onPick,
}: {
  kind: 'dots' | 'bars';
  keys: readonly string[];
  index: number;
  progress: SharedValue<number>;
  label: string;
  goToLabel: (slide: number) => string;
  onPick: ((index: number) => void) | undefined;
}) {
  const side = kind === 'dots' ? 8 : 3;
  return (
    <View
      role={onPick ? 'group' : undefined}
      aria-label={onPick ? label : undefined}
      aria-hidden={!onPick}
      accessibilityElementsHidden={!onPick}
      importantForAccessibility={onPick ? 'auto' : 'no-hide-descendants'}
      className="min-w-0 shrink flex-row flex-wrap items-center"
    >
      <Growing
        keys={keys}
        // Dots that are picked stand 24pt apart, the least a target may.
        gap={onPick && kind === 'dots' ? 16 : 6}
        render={(_, at) =>
          onPick ? (
            <Pressable
              accessibilityRole="button"
              aria-label={goToLabel(at + 1)}
              accessibilityState={{ selected: at === index }}
              aria-selected={at === index}
              // Marks stand too close for a wider target than half the gap.
              hitSlop={{ top: 10, bottom: 10, left: side, right: side }}
              onPress={() => onPick(at)}
              className="h-6 justify-center"
            >
              <Mark kind={kind} index={at} progress={progress} />
            </Pressable>
          ) : (
            <View className="h-6 justify-center">
              <Mark kind={kind} index={at} progress={progress} />
            </View>
          )
        }
      />
    </View>
  );
}

const thumb = { width: 65, gap: 8 };

/** The pictures under a gallery. */
export function CarouselThumbnails({
  keys,
  pictures,
  index,
  label,
  goToLabel,
  onPick,
}: {
  keys: readonly string[];
  pictures: ReadonlyMap<string, ReactNode>;
  index: number;
  label: string;
  goToLabel: (slide: number) => string;
  onPick: (index: number) => void;
}) {
  const row = useRef<ComponentRef<typeof ScrollView>>(null);
  const width = useRef(0);
  const reduced = useReducedMotion();
  // What a removed slide showed, for as long as its thumbnail folds away.
  const kept = useRef(new Map<string, ReactNode>());
  useEffect(() => {
    for (const [key, picture] of pictures) kept.current.set(key, picture);
  });

  // Keeps the picture of the slide shown in the middle of the row.
  useEffect(() => {
    const x = index * (thumb.width + thumb.gap) - (width.current - thumb.width) / 2;
    row.current?.scrollTo({ x: Math.max(0, x), animated: !reduced });
  }, [index, reduced]);

  return (
    <ScrollView
      ref={row}
      horizontal
      showsHorizontalScrollIndicator={false}
      role="group"
      aria-label={label}
      // Room for the ring, which the scroller would clip.
      className="max-w-full grow-0"
      contentContainerClassName="p-1"
      onLayout={(event) => (width.current = event.nativeEvent.layout.width)}
    >
      <Growing
        keys={keys}
        gap={thumb.gap}
        render={(key, at) => {
          const current = at === index;
          return (
            <Pressable
              accessibilityRole="button"
              aria-label={goToLabel(at + 1)}
              accessibilityState={{ selected: current }}
              aria-selected={current}
              onPress={() => onPick(at)}
              className="h-14 w-[65px]"
            >
              <View className="absolute inset-0 items-center justify-center overflow-hidden rounded-lg bg-row">
                {pictures.get(key) ?? kept.current.get(key)}
              </View>
              <AnimatedView
                pointerEvents="none"
                className="absolute -inset-0.5 rounded-lg border-2 border-accent"
                style={[{ opacity: current ? 1 : 0 }, stateTransition(['opacity'])]}
              />
            </Pressable>
          );
        }}
      />
    </ScrollView>
  );
}
