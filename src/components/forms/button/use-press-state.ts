import { useState } from 'react';
import type { PressableProps } from 'react-native';

type Handlers = Pick<PressableProps, 'onPressIn' | 'onPressOut' | 'onHoverIn' | 'onHoverOut'>;

/**
 * Whether a control is pressed or under a pointer (a trackpad, a mouse on the
 * web), for the looks that move between those states.
 */
export function usePressState(own: Handlers = {}) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const handlers: Handlers = {
    onPressIn: (event) => {
      setPressed(true);
      own.onPressIn?.(event);
    },
    onPressOut: (event) => {
      setPressed(false);
      own.onPressOut?.(event);
    },
    onHoverIn: (event) => {
      setHovered(true);
      own.onHoverIn?.(event);
    },
    onHoverOut: (event) => {
      setHovered(false);
      own.onHoverOut?.(event);
    },
  };
  return { pressed, hovered, handlers };
}
