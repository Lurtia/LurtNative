// The box of a checkbox. Checkbox draws it in its row, and Select in the options
// of a multiple select.
import { useEffect } from 'react';
import Animated, {
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { movement, stateTransition, timing } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';

/** `sm` is 16px, `md` 20px. */
export type CheckboxSize = 'sm' | 'md';

const sizes: Record<CheckboxSize, { box: string; mark: number }> = {
  sm: { box: 'size-4 rounded-[5px]', mark: 10 },
  md: { box: 'size-5 rounded-xs', mark: 14 },
};

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * One stroke of the mark. It draws itself in and takes itself back; without
 * motion it only fades.
 */
function Stroke({
  d,
  length,
  drawn,
  color,
}: {
  d: string;
  length: number;
  drawn: boolean;
  color: string;
}) {
  const reduced = useReducedMotion();
  const line = useSharedValue(drawn ? 1 : 0);
  const opacity = useSharedValue(drawn ? 1 : 0);

  useEffect(() => {
    if (drawn) {
      opacity.value = withTiming(1, timing('quick', 'enter'));
      // Starts once the box has some colour to draw on, at the pace of a pen.
      line.value = withDelay(durations.instant, withTiming(1, movement('base', 'linear')));
    } else {
      opacity.value = withTiming(0, timing('fast', 'exit'));
      line.value = withTiming(0, movement('fast', 'exit'));
    }
  }, [drawn, line, opacity]);

  const props = useAnimatedProps(() => ({
    // Just past the length, or the round cap leaves a dot.
    strokeDashoffset: reduced ? 0 : (1 - line.value) * length * 1.01,
    opacity: opacity.value,
  }));

  return (
    <AnimatedPath
      d={d}
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      strokeDasharray={[length, length * 2]}
      animatedProps={props}
    />
  );
}

export function CheckboxBox({
  checked,
  indeterminate = false,
  size = 'sm',
  disabled = false,
  active = false,
  invalid = false,
}: {
  checked: boolean;
  indeterminate?: boolean;
  size?: CheckboxSize;
  disabled?: boolean;
  /** Pressed or under the pointer. */
  active?: boolean;
  /** Its group has an error. */
  invalid?: boolean;
}) {
  const filled = checked || indeterminate;
  const color = useColor(disabled ? 'disabled-text' : 'on-accent');
  const { box, mark } = sizes[size];

  return (
    <AnimatedView
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      className={cn(
        'items-center justify-center border-[1.5px]',
        box,
        disabled
          ? cn('bg-disabled-bg', filled ? 'border-disabled-bg' : 'border-line')
          : filled
            ? active
              ? 'border-accent-hover bg-accent-hover'
              : 'border-accent bg-accent'
            : cn(
                invalid ? 'border-danger' : 'border-line-input',
                active ? 'bg-surface-hover' : 'bg-surface',
              ),
      )}
      style={[
        stateTransition(['backgroundColor', 'borderColor']),
        // It keeps its colour while the mark is taken back.
        { transitionDelay: filled ? 0 : durations.instant } as object,
      ]}
    >
      <Svg width={mark} height={mark} viewBox="0 0 24 24">
        <Stroke d="M4 12l5 5L20 6" length={22.63} drawn={checked && !indeterminate} color={color} />
        <Stroke d="M5 12h14" length={14} drawn={indeterminate} color={color} />
      </Svg>
    </AnimatedView>
  );
}
