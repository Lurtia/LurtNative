import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';
import Info from 'lucide-react-native/icons/info';
import TriangleAlert from 'lucide-react-native/icons/triangle-exclamation-point';
import X from 'lucide-react-native/icons/x';
import { useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse, shadowRoom } from '../../../lib/collapse';
import { renderIcon } from '../../../lib/icon';
import { fade, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { Crossfade, textKey } from '../shared/crossfade';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';
export type AlertVariant = 'tinted' | 'card';

const tinted: Record<AlertTone, string> = {
  info: 'bg-alert-info',
  success: 'bg-alert-success',
  warning: 'bg-alert-warning',
  danger: 'bg-alert-danger',
};

const cardMark: Record<AlertTone, string> = {
  info: 'bg-info-soft',
  success: 'bg-success-soft',
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
};

const icons = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleX };

const dismissMotion = fade('quick', 'fast');

export interface AlertProps extends Omit<ViewProps, 'children'> {
  title: ReactNode;
  description?: ReactNode;
  /** A tinted bar, or a card with a shadow. @default 'tinted' */
  variant?: AlertVariant;
  /** @default 'info' */
  tone?: AlertTone;
  /** Buttons under the message. */
  action?: ReactNode;
  /** Whether it has a button that closes it. @default true */
  closeButton?: boolean;
  /** The name of that button. @default 'Close' */
  closeLabel?: string;
  /** Instead of the icon of the tone. */
  icon?: ReactNode;
  open?: boolean;
  /** @default true */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Whether it opens and is announced as it is mounted. Pass `false` for one
   * that is part of the screen from the start. @default true
   */
  appear?: boolean;
  /** The gap of the column it is in, which closes with it. @default 0 */
  collapseGap?: number;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

function Dismiss({ label, onPress }: { label: string; onPress: () => void }) {
  const [pressed, setPressed] = useState(false);
  const muted = useColor('text-muted');
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={6}
      entering={dismissMotion.entering}
      exiting={dismissMotion.exiting}
      className={cn(
        'size-8 shrink-0 items-center justify-center rounded-control',
        pressed ? 'bg-text/12' : 'bg-text/0',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <X size={16} color={muted} />
    </AnimatedPressable>
  );
}

/** A message that stays in the screen. */
export function Alert({
  title,
  description,
  variant = 'tinted',
  tone = 'info',
  action,
  closeButton = true,
  closeLabel = 'Close',
  icon,
  open: openProp,
  defaultOpen = true,
  onOpenChange,
  appear = true,
  collapseGap = 0,
  className,
  ...props
}: AlertProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const ink = useColor(tone);
  const Icon = icons[tone];
  const card = variant === 'card';
  const urgent = tone === 'warning' || tone === 'danger';

  useAnnouncement(
    open && appear,
    [title, description].filter((part) => typeof part === 'string').join('. ') || undefined,
  );

  return (
    // The room around a card is for its shadow.
    <Collapse
      open={open}
      appear={appear}
      gap={collapseGap}
      bleed={card ? shadowRoom.around : 0}
      bleedBottom={card ? shadowRoom.below : 0}
    >
      <View
        role={urgent ? 'alert' : undefined}
        accessibilityLiveRegion={urgent ? 'assertive' : 'polite'}
        {...props}
        className={cn(
          'w-full flex-row items-start gap-3 rounded-xl p-3',
          card ? 'bg-surface-raised shadow-soft-4' : tinted[tone],
          className,
        )}
      >
        <AnimatedView
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className={cn(
            'size-8 shrink-0 items-center justify-center rounded-full',
            card ? cardMark[tone] : 'bg-surface-raised',
          )}
          style={stateTransition(['backgroundColor'], false)}
        >
          <Crossfade swapKey={present(icon) ? 'icon' : tone}>
            {present(icon) ? (
              renderIcon(icon, { size: 18, color: ink })
            ) : (
              <Icon size={18} color={ink} />
            )}
          </Crossfade>
        </AnimatedView>
        <View className="min-w-0 flex-1 gap-1 pt-1.5 pb-1">
          <Crossfade swapKey={textKey(title)}>
            <Text size="md" weight="semibold">
              {title}
            </Text>
          </Crossfade>
          <Collapse open={present(description)} gap={4}>
            <Crossfade swapKey={textKey(description)}>
              <Text size="sm" tone="muted">
                {description}
              </Text>
            </Crossfade>
          </Collapse>
          <Collapse open={present(action)} gap={4} bleed={4}>
            <View className="flex-row flex-wrap items-center gap-1 pt-2">{action}</View>
          </Collapse>
        </View>
        {closeButton ? <Dismiss label={closeLabel} onPress={() => setOpen(false)} /> : null}
      </View>
    </Collapse>
  );
}
