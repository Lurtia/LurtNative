import { useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { fade } from '../../../lib/motion';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useCycle } from '../../../lib/use-cycle';
import { useColor } from '../../../theme/use-theme';

const motion = fade('quick', 'fast');

function Segment({ width }: { width: ReturnType<typeof useSharedValue<number>> }) {
  const accent = useColor('accent');
  const progress = useCycle(1400);
  // From just off one end to just off the other.
  const style = useAnimatedStyle(() => {
    const segment = width.value * 0.35;
    return {
      width: segment,
      transform: [{ translateX: -segment + progress.value * (width.value + segment) }],
    };
  });
  return <Animated.View style={[{ height: 2, borderRadius: 1, backgroundColor: accent }, style]} />;
}

/**
 * The line along the bottom of a field that is loading: 2px, 24px in from both
 * ends and 5px above the edge, clear of the focus border. It goes inside the box
 * that draws the field's border.
 */
export function LoadingLine({ loading, label }: { loading: boolean; label: string }) {
  const width = useSharedValue(0);
  const [measured, setMeasured] = useState(false);
  useAnnouncement(loading, label);

  if (!loading) return null;
  return (
    <AnimatedView
      pointerEvents="none"
      testID="loading-line"
      entering={motion.entering}
      exiting={motion.exiting}
      // 1px less than 24 and 5: the border of the field.
      className="absolute bottom-[4px] left-[23px] right-[23px] h-0.5 overflow-hidden rounded-[1px]"
      onLayout={(event) => {
        width.value = event.nativeEvent.layout.width;
        if (!measured) setMeasured(true);
      }}
    >
      {measured ? <Segment width={width} /> : null}
    </AnimatedView>
  );
}
