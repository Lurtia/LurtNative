import { useCallback, useEffect, useRef } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { movement, timing, type Duration } from '../../../lib/motion';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The fill that slides to the selected item of a row or a column: the
 * `motion-indicator` of the web library. Each item reports where it is with
 * `measure(key)`; the indicator follows the selected one, also when the items
 * move or resize. It fades out while nothing is selected.
 *
 * Under reduced motion nothing slides: `reduced` is true, and the items paint
 * themselves and cross-fade instead.
 *
 * With `glide` off it is the fill under a finger: it fades in where the item is
 * and fades out again, and never travels. Drawn before the indicator, it stays
 * under it.
 */
export function useIndicator(
  selected: string | null | undefined,
  {
    duration = 'base',
    shape,
    glide = true,
  }: { duration?: Duration; shape?: (box: Box) => Box; glide?: boolean } = {},
) {
  const reduced = useReducedMotion();
  const boxes = useRef(new Map<string, Box>());
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const opacity = useSharedValue(0);
  const state = useRef({
    selected,
    shape,
    // Where it is now, if it is shown.
    at: null as Box | null,
    // What was selected from the start appears without a fade.
    initial: selected,
  });

  const place = useCallback(() => {
    const { selected: key, shape: fit, at, initial } = state.current;
    const measured = key === null || key === undefined ? undefined : boxes.current.get(key);
    if (!measured) {
      // Not measured yet is not the same as nothing selected.
      if (key === null || key === undefined) {
        opacity.set(withTiming(0, timing('quick')));
        state.current.at = null;
        state.current.initial = undefined;
      }
      return;
    }
    const box = fit ? fit(measured) : measured;
    if (
      at &&
      at.x === box.x &&
      at.y === box.y &&
      at.width === box.width &&
      at.height === box.height
    ) {
      return;
    }
    const to = (value: number) => (at && glide ? withTiming(value, movement(duration)) : value);
    x.set(to(box.x));
    y.set(to(box.y));
    width.set(to(box.width));
    height.set(to(box.height));
    if (!at) {
      opacity.set(key === initial ? 1 : withTiming(1, timing(glide ? 'quick' : 'instant')));
    }
    state.current.at = box;
  }, [duration, glide, x, y, width, height, opacity]);

  useEffect(() => {
    state.current.selected = selected;
    state.current.shape = shape;
    place();
  });

  const measure = useCallback(
    (key: string) => (event: LayoutChangeEvent) => {
      const { x: left, y: top, width: wide, height: high } = event.nativeEvent.layout;
      boxes.current.set(key, { x: left, y: top, width: wide, height: high });
      if (key === state.current.selected) place();
    },
    [place],
  );

  /** For items whose place is worked out by the caller. */
  const set = useCallback(
    (key: string, box: Box) => {
      boxes.current.set(key, box);
      if (key === state.current.selected) place();
    },
    [place],
  );

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    width: width.value,
    height: height.value,
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  return { measure, set, style, reduced };
}
