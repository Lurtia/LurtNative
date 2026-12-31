import type { ComponentRef, Ref } from 'react';
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { cn } from '../../../lib/cn';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { Crossfade, textKey } from '../shared/crossfade';
import { useTween } from './use-tween';
import { figureText, filledShare, finiteValue, toneColors, type ProgressTone } from './value';

export type ProgressCircleSize = 'md' | 'lg';

const sizes = {
  md: { box: 64, line: 6, figure: 'text-body-sm-semibold' },
  lg: { box: 128, line: 10, figure: 'text-heading-h2' },
};

export interface ProgressCircleProps extends Omit<ViewProps, 'children'> {
  /** How far it is. @default 0 */
  value?: number;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 'accent' */
  tone?: ProgressTone;
  /** 64 or 128 across. @default 'md' */
  size?: ProgressCircleSize;
  /** Writes the figure as the value itself. By default it is a percentage. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  /** A line under the figure. */
  caption?: ReactNode;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** How far something with a known length is, with the figure in a ring. Name it with `aria-label`. */
export function ProgressCircle({
  value = 0,
  min = 0,
  max = 100,
  tone = 'accent',
  size = 'md',
  format,
  locale,
  caption,
  className,
  style,
  ...props
}: ProgressCircleProps) {
  const { box, line, figure } = sizes[size];
  const radius = (box - line) / 2;
  const length = 2 * Math.PI * radius;
  const current = finiteValue(value, min);
  const end = Math.min(Math.max(current, min), max);
  const reduced = useReducedMotion();
  // The arc and the figure are drawn from the same number, so they stay together.
  const shown = useTween(end, reduced);
  const share = filledShare(shown, min, max);
  const color = useColor(toneColors[tone]);
  const track = useColor('neutral-soft');
  const circle = { cx: box / 2, cy: box / 2, r: radius, strokeWidth: line, fill: 'none' };
  const captionText =
    typeof caption === 'string' || typeof caption === 'number' ? String(caption) : undefined;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{
        min,
        max,
        now: end,
        text: [figureText(end, { end, min, max, format, locale }), captionText]
          .filter(Boolean)
          .join(', '),
      }}
      {...props}
      className={cn('shrink-0 items-center justify-center', className)}
      style={[{ width: box, height: box }, style]}
    >
      <Svg width={box} height={box} style={{ position: 'absolute' }}>
        <Circle {...circle} stroke={track} />
        <Circle
          {...circle}
          testID="progress-arc"
          stroke={color}
          strokeLinecap="round"
          strokeDasharray={[length, length]}
          strokeDashoffset={length * (1 - share)}
          opacity={share === 0 ? 0 : 1}
          rotation={-90}
          origin={`${box / 2}, ${box / 2}`}
        />
      </Svg>
      {/* No wider than the hole of the ring, however long the caption. */}
      <View className="w-3/4 items-center">
        <Text className={cn('text-center tabular-nums', figure)}>
          {figureText(shown, { end, min, max, format, locale })}
        </Text>
        <Crossfade swapKey={present(caption) ? textKey(caption) : ''} className="self-stretch">
          {present(caption) ? (
            <Text size="xs" tone="muted" className="pt-0.5 text-center">
              {caption}
            </Text>
          ) : null}
        </Crossfade>
      </View>
    </View>
  );
}
