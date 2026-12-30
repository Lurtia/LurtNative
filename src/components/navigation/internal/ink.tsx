import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cubicBezier, FadeIn, ReduceMotion } from 'react-native-reanimated';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { durations, easings, type ColorToken } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { bezier, type Duration } from '../../../lib/motion';

const curve = (ease: keyof typeof easings) =>
  cubicBezier(...(easings[ease] as unknown as [number, number, number, number]));
const standard = curve('standard');
// Late: the colour turns as the indicator gets there.
const late = curve('exit');

/**
 * The colour change of what a sliding indicator passes under: it turns as the
 * indicator arrives, and turns back at once when it leaves, so that nothing
 * vanishes on the way.
 */
export function inkTransition(
  active: boolean,
  properties: string[] = ['color', 'opacity'],
  duration: Duration = 'base',
) {
  return {
    transitionProperty: properties,
    transitionDuration: active ? durations[duration] : durations.quick,
    transitionTimingFunction: active ? late : standard,
  } as object;
}

/** An icon that cross-fades between its colour at rest and its colour when active. */
export function InkIcon({
  icon,
  size,
  color,
  activeColor,
  active,
  duration,
  transition,
}: {
  icon: ReactNode;
  size: number;
  color: ColorToken;
  activeColor: ColorToken;
  active: boolean;
  /** The one of the indicator it keeps step with. */
  duration?: Duration;
  /** A timing of its own for the cross-fade, in place of the one above. */
  transition?: object;
}) {
  const move = transition ?? inkTransition(active, ['opacity'], duration);
  const rest = useColor(color);
  const on = useColor(activeColor);
  return (
    <View
      style={{ width: size, height: size }}
      className="items-center justify-center"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <AnimatedView style={[{ opacity: active ? 0 : 1 }, move]}>
        {renderIcon(icon, { size, color: rest })}
      </AnimatedView>
      <AnimatedView className="absolute" style={[{ opacity: active ? 1 : 0 }, move]}>
        {renderIcon(icon, { size, color: on })}
      </AnimatedView>
    </View>
  );
}

/**
 * A label that is semibold while active. A font cannot be animated, so both
 * weights are drawn and cross-fade; the semibold one sets the width.
 */
export function WeightText({
  children,
  active,
  className,
  activeClassName,
  duration,
  maxFontSizeMultiplier,
}: {
  children: ReactNode;
  active: boolean;
  /** The text style and colour at rest. */
  className: string;
  /** The semibold text style and the colour while active. */
  activeClassName: string;
  duration?: Duration;
  /** For a label in a box that cannot grow with it. */
  maxFontSizeMultiplier?: number;
}) {
  return (
    <View className="max-w-full">
      <AnimatedText
        numberOfLines={1}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        className={cn('text-center', activeClassName)}
        style={[
          { includeFontPadding: false, opacity: active ? 1 : 0 },
          inkTransition(active, ['opacity'], duration),
        ]}
      >
        {children}
      </AnimatedText>
      <AnimatedText
        numberOfLines={1}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no"
        className={cn('absolute inset-x-0 text-center', className)}
        style={[
          { includeFontPadding: false, opacity: active ? 0 : 1 },
          inkTransition(active, ['opacity'], duration),
        ]}
      >
        {children}
      </AnimatedText>
    </View>
  );
}

/** For what joins a row: it fades in once the others have made some room. */
export const appear = FadeIn.duration(durations.quick)
  .delay(durations.instant)
  .easing(bezier('enter'))
  .reduceMotion(ReduceMotion.Never);
