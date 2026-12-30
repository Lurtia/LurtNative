import type { ReactNode } from 'react';
import { View } from 'react-native';
import { cubicBezier } from 'react-native-reanimated';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { durations, easings, type ColorToken } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';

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
export function inkTransition(active: boolean, properties: string[] = ['color', 'opacity']) {
  return {
    transitionProperty: properties,
    transitionDuration: active ? durations.base : durations.quick,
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
}: {
  icon: ReactNode;
  size: number;
  color: ColorToken;
  activeColor: ColorToken;
  active: boolean;
}) {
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
      <AnimatedView style={[{ opacity: active ? 0 : 1 }, inkTransition(active)]}>
        {renderIcon(icon, { size, color: rest })}
      </AnimatedView>
      <AnimatedView
        className="absolute"
        style={[{ opacity: active ? 1 : 0 }, inkTransition(active)]}
      >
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
}: {
  children: ReactNode;
  active: boolean;
  /** The text style and colour at rest. */
  className: string;
  /** The semibold text style and the colour while active. */
  activeClassName: string;
}) {
  return (
    <View className="max-w-full">
      <AnimatedText
        numberOfLines={1}
        className={cn('text-center', activeClassName)}
        style={[
          { includeFontPadding: false, opacity: active ? 1 : 0 },
          inkTransition(active, ['opacity']),
        ]}
      >
        {children}
      </AnimatedText>
      <AnimatedText
        numberOfLines={1}
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no"
        className={cn('absolute inset-x-0 text-center', className)}
        style={[
          { includeFontPadding: false, opacity: active ? 0 : 1 },
          inkTransition(active, ['opacity']),
        ]}
      >
        {children}
      </AnimatedText>
    </View>
  );
}
