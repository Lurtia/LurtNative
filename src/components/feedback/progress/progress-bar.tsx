import type { ComponentRef, Ref } from 'react';
import { View, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { figureText, filledShare, finiteValue, toneColors, type ProgressTone } from './value';

export interface ProgressBarProps extends ViewProps {
  /** How far it is. @default 0 */
  value?: number;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 'accent' */
  tone?: ProgressTone;
  /** How the value is read out, such as `{ style: 'unit', unit: 'gigabyte' }`. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** How far something with a known length is. Name it with `aria-label`. */
export function ProgressBar({
  value = 0,
  min = 0,
  max = 100,
  tone = 'accent',
  format,
  locale,
  className,
  children,
  ...props
}: ProgressBarProps) {
  const reduced = useReducedMotion();
  const current = finiteValue(value, min);
  const share = filledShare(current, min, max);
  const color = useColor(toneColors[tone]);
  const end = Math.min(Math.max(current, min), max);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{
        min,
        max,
        now: end,
        text: figureText(end, { end, min, max, format, locale }),
      }}
      {...props}
      className={cn('w-full gap-1.5', className)}
    >
      {children}
      <View className="h-2 w-full overflow-hidden rounded-full bg-neutral-soft">
        <AnimatedView
          testID="progress-fill"
          className="h-full rounded-full"
          style={[
            { width: `${share * 100}%`, backgroundColor: color },
            moveTransition(['width', 'backgroundColor'], 'base', reduced),
          ]}
        />
      </View>
    </View>
  );
}
