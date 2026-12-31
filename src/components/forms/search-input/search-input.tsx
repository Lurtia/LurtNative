import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { useImperativeHandle, useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import type { TextInput } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { fade, layout } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { Text } from '../../typography/text';
import { IconButton } from '../button/icon-button';
import { endButtons } from '../field/end-button';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';

export interface SearchInputProps extends Omit<
  TextFieldProps,
  'leadingIcon' | 'trailingIcon' | 'multiline' | 'ref'
> {
  /** `filled` is a grey pill without an edge. @default 'outline' */
  variant?: 'outline' | 'filled';
  /** @default 'Search' */
  placeholder?: string;
  /**
   * A hint of the hardware-keyboard shortcut, shown while the field is empty:
   * text, or an element such as a `KeyboardKey`.
   */
  shortcut?: ReactNode;
  /** What screen readers say for `shortcut`, such as "Command K". */
  shortcutLabel?: string;
  /** The name of the button that empties the field. @default 'Clear search' */
  clearLabel?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

const motion = fade('quick', 'fast');

/** A field to search with, with a button that empties it. */
export function SearchInput({
  variant = 'outline',
  size = 'sm',
  placeholder = 'Search',
  shortcut,
  shortcutLabel,
  clearLabel = 'Clear search',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  onChangeText,
  disabled = false,
  readOnly,
  ref,
  ...props
}: SearchInputProps) {
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useImperativeHandle(ref, () => input.current!);
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const filled = value !== '';
  const end =
    filled && !disabled && !readOnly
      ? 'clear'
      : !filled && !disabled && present(shortcut)
        ? 'shortcut'
        : 'none';
  const button = endButtons[size];

  const clear = () => {
    setValue('');
    onChangeText?.('');
    input.current?.focus();
  };

  return (
    <TextFieldBase
      returnKeyType="search"
      inputMode="search"
      autoCorrect={false}
      {...props}
      ref={input}
      size={size}
      placeholder={placeholder}
      value={value}
      onValueChange={setValue}
      onChangeText={onChangeText}
      disabled={disabled}
      readOnly={readOnly}
      leadingIcon={<Search />}
      boxClassName={
        variant === 'filled' && !props.error ? 'border-transparent bg-row pe-[3px]' : 'pe-[3px]'
      }
      endSlot={
        <AnimatedView layout={layout('quick')} className="flex-row items-center justify-end">
          <LayoutAnimationConfig skipEntering>
            {end === 'none' ? null : (
              <AnimatedView key={end} entering={motion.entering} exiting={motion.exiting}>
                {end === 'clear' ? (
                  <IconButton
                    aria-label={clearLabel}
                    variant="ghost-neutral"
                    size={button.size}
                    className={button.className}
                    onPress={clear}
                  >
                    <X />
                  </IconButton>
                ) : (
                  <AnimatedView
                    accessible={shortcutLabel !== undefined}
                    aria-label={shortcutLabel}
                    className="pe-2"
                  >
                    {typeof shortcut === 'string' ? (
                      <Text size="xs" tone="subtle">
                        {shortcut}
                      </Text>
                    ) : (
                      shortcut
                    )}
                  </AnimatedView>
                )}
              </AnimatedView>
            )}
          </LayoutAnimationConfig>
        </AnimatedView>
      }
    />
  );
}
