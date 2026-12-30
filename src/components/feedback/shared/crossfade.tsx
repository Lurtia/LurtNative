import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { clip } from '../../../lib/clip';
import { shadowRoom } from '../../../lib/collapse';
import { fade, moveTransition } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';

// Room around the content that is not clipped, so that shadows are whole.
const bleeding = { margin: -shadowRoom.around, marginBottom: -shadowRoom.below } as const;
const room = { padding: shadowRoom.around, paddingBottom: shadowRoom.below } as const;

const { entering, exiting } = fade('quick', 'fast');
// The old words are nearly gone before the new ones show, or they lie on each other.
const arrive = entering.delay(durations.instant);

export interface CrossfadeProps {
  /** A change of it fades the old content out under the new one. */
  swapKey: string;
  /** Goes on the box around both. */
  className?: string;
  /** Goes on the box of the content. */
  contentClassName?: string;
  children?: ReactNode;
}

/**
 * One thing in the place of another: the two cross-fade, and the box eases to
 * the height of the new one.
 */
export function Crossfade({ swapKey, className, contentClassName, children }: CrossfadeProps) {
  const reduced = useReducedMotion();
  const [height, setHeight] = useState<number>();
  // What is there at first is just there; what replaces it fades in.
  const [first] = useState(swapKey);
  const [swapped, setSwapped] = useState(false);
  if (swapKey !== first && !swapped) setSwapped(true);

  return (
    <View pointerEvents="box-none" className={className}>
      <AnimatedView
        pointerEvents="box-none"
        style={[
          clip,
          bleeding,
          height === undefined
            ? undefined
            : [{ height }, moveTransition(['height'], 'base', reduced)],
        ]}
      >
        <View
          pointerEvents="box-none"
          className="shrink-0"
          style={room}
          onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        >
          <AnimatedView
            key={swapKey}
            entering={swapped ? arrive : undefined}
            exiting={exiting}
            className={contentClassName}
          >
            {children}
          </AnimatedView>
        </View>
      </AnimatedView>
    </View>
  );
}

/** Changes when plain text does, so that the old line fades out under the new one. */
export const textKey = (node: ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? `text:${node}` : 'node';
