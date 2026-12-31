import type { ComponentRef, Ref } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade } from '../../../lib/motion';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useCycle } from '../../../lib/use-cycle';
import { useColor } from '../../../theme/use-theme';

export type SpinnerTone = 'accent' | 'neutral';
export type SpinnerSize = 'sm' | 'md' | 'lg' | 'xl';

// Diameter and line width.
const sizes: Record<SpinnerSize, { box: number; line: number }> = {
  sm: { box: 16, line: 2 },
  md: { box: 24, line: 3 },
  lg: { box: 32, line: 4 },
  xl: { box: 48, line: 5 },
};

const motion = fade('quick', 'fast');

export interface SpinnerProps extends Omit<ViewProps, 'children'> {
  /** @default 'accent' */
  tone?: SpinnerTone;
  /** 16, 24, 32 or 48 across. @default 'sm' */
  size?: SpinnerSize;
  /** Instead of the colour of the `tone`, such as for a spinner on a fill. */
  color?: string;
  /**
   * What a screen reader hears, once, as the spinner appears. Pass `null` (or an
   * empty string) to hide the spinner from it, when the text next to it already
   * says what is happening.
   * @default 'Loading'
   */
  label?: string | null;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * A wait of unknown length. It turns once a second on average, speeding up and
 * slowing down; under reduced motion it turns steadily. It fades in and out by
 * itself.
 */
export function Spinner({
  tone = 'accent',
  size = 'sm',
  color,
  label = 'Loading',
  className,
  style,
  ...props
}: SpinnerProps) {
  const { box, line } = sizes[size];
  const radius = (box - line) / 2;
  const length = 2 * Math.PI * radius;
  const toned = useColor(tone === 'accent' ? 'accent' : 'text-muted');
  const stroke = color ?? toned;
  const progress = useCycle(2000);
  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 720}deg` }],
  }));
  useAnnouncement(true, label || undefined);
  const circle = {
    cx: box / 2,
    cy: box / 2,
    r: radius,
    fill: 'none',
    stroke,
    strokeWidth: line,
  };

  return (
    <AnimatedView
      accessible={Boolean(label)}
      accessibilityRole={label ? 'progressbar' : undefined}
      accessibilityLabel={label || undefined}
      accessibilityElementsHidden={!label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      entering={motion.entering}
      exiting={motion.exiting}
      {...props}
      className={cn('shrink-0', className)}
      style={[{ width: box, height: box }, style]}
    >
      <Animated.View style={turn}>
        <View>
          <Svg width={box} height={box}>
            <Circle {...circle} opacity={0.22} />
            {/* A 100 degree arc, from twelve o'clock. */}
            <Circle
              {...circle}
              strokeLinecap="round"
              strokeDasharray={[(length * 100) / 360, length]}
              rotation={-90}
              origin={`${box / 2}, ${box / 2}`}
            />
          </Svg>
        </View>
      </Animated.View>
    </AnimatedView>
  );
}
