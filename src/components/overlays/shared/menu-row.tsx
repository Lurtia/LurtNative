// One action in a list that comes up over the screen: Menu and ActionSheet draw
// theirs with it. Not exported.
import { useState, type ReactNode } from 'react';
import {
  View,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AnimatedPressable } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';

/** `danger` marks a destructive action. */
export type MenuItemVariant = 'default' | 'danger';

export interface MenuRowProps {
  variant?: MenuItemVariant;
  /** A 16px icon before the label. */
  icon?: ReactNode;
  /** A key hint at the end. It only shows the shortcut: listen for the keys yourself. */
  shortcut?: ReactNode;
  /**
   * Why it cannot be used now, such as `Needs a connection`. It then looks
   * disabled and does nothing, and the reason shows under the label.
   */
  unavailable?: string | undefined;
  disabled?: boolean | undefined;
  /** What is at the end, after the shortcut. */
  trailing?: ReactNode;
  /** The label in the middle of the row, as in an action sheet. */
  centered?: boolean;
  role?: AccessibilityRole;
  state?: AccessibilityState;
  'aria-label'?: string | undefined;
  testID?: string | undefined;
  /** Merged with the row's classes. */
  className?: string | undefined;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
  children: ReactNode;
}

export function MenuRow({
  variant = 'default',
  icon,
  shortcut,
  unavailable,
  disabled = false,
  trailing,
  centered = false,
  role = 'menuitem',
  state,
  'aria-label': ariaLabel,
  testID,
  className,
  style,
  onPress,
  children,
}: MenuRowProps) {
  const [pressed, setPressed] = useState(false);
  const off = disabled || Boolean(unavailable);
  const danger = variant === 'danger';
  const ink = off ? 'disabled-text' : danger ? 'danger' : 'text';
  const iconColor = useColor(ink);
  const muted = useColor(off ? 'disabled-text' : 'text-muted');
  const label = typeof children === 'string' ? children : undefined;

  return (
    <AnimatedPressable
      testID={testID}
      accessibilityRole={role}
      accessibilityLabel={ariaLabel ?? label}
      accessibilityHint={unavailable}
      accessibilityState={{ ...state, disabled: off }}
      aria-checked={state?.checked}
      aria-expanded={state?.expanded}
      aria-disabled={off}
      // One with a reason is still reached, to hear it.
      // Left unset, or Pressable would write it over the state above.
      disabled={disabled && !unavailable ? true : undefined}
      onPress={() => {
        if (!off) onPress();
      }}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      className={cn(
        'min-h-11 flex-row items-center gap-2.5 rounded-lg px-3.5 py-1.5 web:outline-none web:pointer-fine:min-h-10',
        centered && 'min-h-12 justify-center',
        pressed && !off
          ? danger
            ? 'bg-alert-danger'
            : 'bg-surface-hover'
          : danger
            ? 'bg-alert-danger/0'
            : 'bg-surface-hover/0',
        className,
      )}
      style={[stateTransition(['backgroundColor'], pressed), style]}
    >
      {present(icon) ? (
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          className="size-4 items-center justify-center"
        >
          {renderIcon(icon, { size: 16, color: iconColor })}
        </View>
      ) : null}
      <View className={cn('min-w-0', centered ? 'shrink' : 'flex-1')}>
        {typeof children === 'string' || typeof children === 'number' ? (
          <Text
            size={centered ? 'lg' : 'md'}
            weight={centered ? 'medium' : 'regular'}
            tone={off ? 'disabled' : danger ? 'danger' : 'default'}
            numberOfLines={1}
            className={cn(centered && 'text-center')}
          >
            {children}
          </Text>
        ) : (
          children
        )}
        {unavailable ? (
          <Text size="xs" tone="muted">
            {unavailable}
          </Text>
        ) : null}
      </View>
      {present(shortcut) ? (
        typeof shortcut === 'string' ? (
          <Text size="xs" className={off ? 'text-disabled-text' : 'text-text-muted'}>
            {shortcut}
          </Text>
        ) : (
          <View className="flex-row items-center gap-1">
            {renderIcon(shortcut, { size: 16, color: muted })}
          </View>
        )
      ) : null}
      {trailing}
    </AnimatedPressable>
  );
}
