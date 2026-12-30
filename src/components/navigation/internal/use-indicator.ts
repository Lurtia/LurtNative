import { useCallback, useState } from 'react';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';
import { cubicBezier, useReducedMotion } from 'react-native-reanimated';

import type { Duration } from '../../../lib/motion';
import { durations, easings } from '../../../theme/tokens';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const standard = cubicBezier(...(easings.standard as unknown as [number, number, number, number]));

const same = (a: Box, b: Box) =>
  a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;

interface Placement {
  box: Box | null;
  visible: boolean;
  /** It was already in sight, so it travels there rather than appear there. */
  glide: boolean;
}

/**
 * The fill that slides to the selected item of a row or a column: the
 * `motion-indicator` of the web library. Each item reports where it is with
 * `measure(key)`; the indicator follows the selected one, also when the items
 * move or resize. It fades out while nothing is selected.
 *
 * It moves by a CSS transition of the same commit that recolours the items, so
 * the two keep step.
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
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  const none = selected === null || selected === undefined;
  // What was selected from the start appears without a fade; what is selected
  // after nothing was fades in.
  const [empty, setEmpty] = useState(none);
  if (none && !empty) setEmpty(true);
  const [placement, setPlacement] = useState<Placement>({
    box: null,
    visible: false,
    glide: false,
  });

  const measured = none ? undefined : boxes[selected];
  if (measured) {
    const box = shape ? shape(measured) : measured;
    if (!placement.visible || !placement.box || !same(placement.box, box)) {
      setPlacement({ box, visible: true, glide: placement.visible && glide });
    }
  } else if (none && placement.visible) {
    // Not measured yet is not the same as nothing selected.
    setPlacement({ ...placement, visible: false, glide: false });
  }

  /** For items whose place is worked out by the caller. */
  const set = useCallback((key: string, { x, y, width, height }: Box) => {
    setBoxes((now) => {
      const box = { x, y, width, height };
      return now[key] && same(now[key], box) ? now : { ...now, [key]: box };
    });
  }, []);

  const measure = useCallback(
    (key: string) => (event: LayoutChangeEvent) => set(key, event.nativeEvent.layout),
    [set],
  );

  const { box, visible } = placement;
  const travels = placement.glide && !reduced;
  // Nothing to draw until there is somewhere to be, unless it has to fade in.
  const style =
    box || empty
      ? ({
          opacity: visible ? 1 : 0,
          width: box?.width ?? 0,
          height: box?.height ?? 0,
          transform: [{ translateX: box?.x ?? 0 }, { translateY: box?.y ?? 0 }],
          transitionProperty: travels ? ['transform', 'width', 'height', 'opacity'] : ['opacity'],
          transitionDuration: glide ? durations[duration] : durations.instant,
          transitionTimingFunction: standard,
        } as object as ViewStyle)
      : null;

  return { measure, set, style, reduced };
}
