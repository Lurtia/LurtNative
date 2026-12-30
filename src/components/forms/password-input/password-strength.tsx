import { useEffect, useRef } from 'react';
import { AccessibilityInfo, View, type ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { fade, stateTransition } from '../../../lib/motion';
import { Text } from '../../typography/text';

export type PasswordStrengthLevel = 'empty' | 'weak' | 'fair' | 'good' | 'strong';

const levels = {
  empty: { value: 0, bar: '', tone: 'muted', caption: 'Use 8 characters or more.' },
  weak: { value: 1, bar: 'bg-danger', tone: 'danger', caption: 'Weak: easy to guess.' },
  fair: {
    value: 2,
    bar: 'bg-warning',
    tone: 'warning',
    caption: 'Fair: add a number or a symbol.',
  },
  good: { value: 3, bar: 'bg-accent', tone: 'accent', caption: 'Good password.' },
  strong: { value: 4, bar: 'bg-success', tone: 'success', caption: 'Strong password.' },
} as const;

const segments = [1, 2, 3, 4];
const motion = fade('quick', 'fast');

export interface PasswordStrengthProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** How strong the password is. The app judges; this only shows it. @default 'empty' */
  level?: PasswordStrengthLevel;
  /** The words under the bars, in place of the level's own. An empty string shows none. */
  children?: string;
}

/** Four bars and a line that say how strong a password is. */
export function PasswordStrength({
  level = 'empty',
  children,
  className,
  'aria-label': label = 'Password strength',
  ...props
}: PasswordStrengthProps) {
  const { value, bar, tone, caption } = levels[level];
  const words = children ?? caption;

  const was = useRef(level);
  useEffect(() => {
    if (was.current === level) return;
    was.current = level;
    if (words) AccessibilityInfo.announceForAccessibility(words);
  }, [level, words]);

  return (
    <View {...props} className={cn('w-full', className)}>
      <View
        accessible
        accessibilityRole="progressbar"
        aria-label={label}
        accessibilityValue={{ min: 0, max: segments.length, now: value, text: words || caption }}
        className="flex-row gap-1"
      >
        {segments.map((segment) => (
          <AnimatedView
            key={segment}
            testID={segment <= value ? 'strength-filled' : 'strength-empty'}
            className={cn('h-1 flex-1 rounded-full', segment <= value ? bar : 'bg-neutral-soft')}
            style={stateTransition(['backgroundColor'])}
          />
        ))}
      </View>
      <AutoHeight>
        {words ? (
          <AnimatedView
            key={`${level}:${words.replace(/\d+/g, '#')}`}
            entering={motion.entering}
            exiting={motion.exiting}
            className="pt-1.5"
          >
            <Text size="xs" tone={tone}>
              {words}
            </Text>
          </AnimatedView>
        ) : null}
      </AutoHeight>
    </View>
  );
}
