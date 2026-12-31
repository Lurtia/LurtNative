import Check from 'lucide-react-native/icons/check';
import Minus from 'lucide-react-native/icons/minus';
import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, View, type ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { IconSwap } from '../../../lib/icon-swap';
import { fade, layout } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';

export interface PasswordRequirementsProps extends ViewProps {
  className?: string;
}

/** The list of what a password has to have, one `PasswordRequirement` each. */
export function PasswordRequirements({ className, ...props }: PasswordRequirementsProps) {
  return <View role="list" {...props} className={cn('w-full gap-1', className)} />;
}

export interface PasswordRequirementProps extends ViewProps {
  className?: string;
  /** Whether the password has it. A change is announced. @default false */
  met?: boolean;
  /** What a screen reader reads before a rule that is met. @default 'Met' */
  metLabel?: string;
  /** What a screen reader reads before a rule that is not. @default 'Missing' */
  missingLabel?: string;
  /** The rule. */
  children?: ReactNode;
}

const motion = fade('quick', 'fast');

/** One rule, with a tick once the password has it. */
export function PasswordRequirement({
  met = false,
  metLabel = 'Met',
  missingLabel = 'Missing',
  className,
  children,
  ...props
}: PasswordRequirementProps) {
  const success = useColor('success');
  const muted = useColor('text-muted');
  const rule = typeof children === 'string' ? children : undefined;
  const label = rule === undefined ? undefined : `${met ? metLabel : missingLabel}: ${rule}`;

  const was = useRef(met);
  useEffect(() => {
    if (was.current === met) return;
    was.current = met;
    if (label !== undefined) AccessibilityInfo.announceForAccessibility(label);
  }, [met, label]);

  return (
    <AnimatedView
      role="listitem"
      entering={motion.entering}
      exiting={motion.exiting}
      layout={layout('quick')}
      accessible
      aria-label={label}
      {...props}
      className={cn('flex-row items-start gap-1.5', className)}
    >
      {/* 14px in the 16px line of the first row of the text. */}
      <View className="mt-px" aria-hidden importantForAccessibility="no-hide-descendants">
        <IconSwap name={met ? 'met' : 'missing'} size={14}>
          {met ? <Check size={14} color={success} /> : <Minus size={14} color={muted} />}
        </IconSwap>
      </View>
      <View className="min-w-0 shrink">
        {rule === undefined ? (
          children
        ) : (
          <AutoHeight>
            <Text size="xs" tone={met ? 'default' : 'muted'}>
              {rule}
            </Text>
          </AutoHeight>
        )}
      </View>
    </AnimatedView>
  );
}
