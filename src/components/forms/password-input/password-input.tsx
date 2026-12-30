import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Lock from 'lucide-react-native/icons/lock';
import { useEffect, useRef } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { IconSwap } from '../../../lib/icon-swap';
import { timing } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { IconButton } from '../button/icon-button';
import { endButtons } from '../field/end-button';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';

export interface PasswordInputProps extends Omit<
  TextFieldProps,
  'leadingIcon' | 'trailingIcon' | 'secureTextEntry' | 'multiline'
> {
  /** A lock before the text. @default true */
  lockIcon?: boolean;
  /** Whether the password shows as text. */
  revealed?: boolean;
  /** @default false */
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /**
   * The name of the eye button. Whether it is on is told by its state.
   * @default 'Show password'
   */
  revealLabel?: string;
}

/** A password field with a button that shows what was typed. */
export function PasswordInput({
  lockIcon = true,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  revealLabel = 'Show password',
  size = 'sm',
  disabled = false,
  autoComplete = 'current-password',
  textContentType,
  ...props
}: PasswordInputProps) {
  const [revealed, setRevealed] = useControllableState(
    revealedProp,
    defaultRevealed,
    onRevealedChange,
  );
  const button = endButtons[size];

  // The system swaps dots for letters at once, so the new text fades in.
  const opacity = useSharedValue(1);
  const shown = useRef(revealed);
  useEffect(() => {
    if (shown.current === revealed) return;
    shown.current = revealed;
    opacity.value = 0.2;
    opacity.value = withTiming(1, timing('base'));
  }, [revealed, opacity]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <TextFieldBase
      autoCapitalize="none"
      autoCorrect={false}
      spellCheck={false}
      {...props}
      size={size}
      disabled={disabled}
      autoComplete={autoComplete}
      textContentType={
        textContentType ?? (autoComplete === 'new-password' ? 'newPassword' : 'password')
      }
      secureTextEntry={!revealed}
      leadingIcon={lockIcon ? <Lock /> : null}
      boxClassName="pe-[3px]"
      inputStyle={fadeStyle}
      endSlot={
        <IconButton
          aria-label={revealLabel}
          accessibilityRole="togglebutton"
          accessibilityState={{ checked: revealed }}
          aria-checked={revealed}
          variant="ghost-neutral"
          size={button.size}
          className={button.className}
          disabled={disabled}
          onPress={() => setRevealed(!revealed)}
        >
          <IconSwap name={revealed ? 'hide' : 'show'}>
            <RevealIcon revealed={revealed} />
          </IconSwap>
        </IconButton>
      }
    />
  );
}

/** Takes the colour the button gives its icon. */
function RevealIcon({
  revealed,
  size = 16,
  color,
}: {
  revealed: boolean;
  size?: number;
  color?: string;
}) {
  const Icon = revealed ? EyeOff : Eye;
  return <Icon size={size} color={color} />;
}
