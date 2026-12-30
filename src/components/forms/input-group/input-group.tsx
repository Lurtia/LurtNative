import { isValidElement, type ReactNode } from 'react';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useFieldControl } from '../field/field-context';
import { TextFieldBase, type TextFieldProps } from '../text-field/text-field';
import type { FieldSize } from '../field/field-styles';
import { addonHeights, InputGroupContext } from './input-group-context';

export interface InputGroupProps extends Omit<
  TextFieldProps,
  'leadingIcon' | 'trailingIcon' | 'multiline'
> {
  /**
   * What stands before the text: `InputAddon`, `InputAddonButton`,
   * `InputAddonIconButton` or `InputAddonSelect`. One that is added or removed
   * eases in or out, and one of another kind cross-fades; give two of the same
   * component different `key`s for that.
   */
  leadingAddon?: ReactNode;
  /** What stands after the text. It behaves as `leadingAddon` does. */
  trailingAddon?: ReactNode;
}

// The space between the text and the pill's edge or an addon.
const inputPadding: Record<FieldSize, string> = { sm: 'px-2', md: 'px-3', lg: 'px-4' };

const motion = fade('quick', 'fast');

// A release build shortens the names of components, so each gets a number instead.
const numbers = new WeakMap<object, number>();
let last = 0;
function numberOf(type: unknown) {
  if (typeof type !== 'function' && (typeof type !== 'object' || type === null)) return type;
  let number = numbers.get(type);
  if (number === undefined) numbers.set(type, (number = ++last));
  return number;
}

const kind = (addon: ReactNode) =>
  isValidElement(addon) ? `${String(numberOf(addon.type))}:${addon.key ?? ''}` : typeof addon;

/** The place of one addon. It eases to the width of what is put in it. */
function Slot({ addon, size }: { addon: ReactNode; size: FieldSize }) {
  return (
    <AnimatedView
      layout={layout('quick')}
      className={cn('shrink-0 flex-row items-center', addonHeights[size])}
    >
      <LayoutAnimationConfig skipEntering>
        {present(addon) ? (
          <AnimatedView key={kind(addon)} entering={motion.entering} exiting={motion.exiting}>
            {addon}
          </AnimatedView>
        ) : null}
      </LayoutAnimationConfig>
    </AnimatedView>
  );
}

/** A field with addons inside its pill: a prefix, an icon, a button or a small select. */
export function InputGroup({
  size = 'sm',
  leadingAddon,
  trailingAddon,
  disabled: disabledProp = false,
  ...props
}: InputGroupProps) {
  const { disabled } = useFieldControl({ disabled: disabledProp });
  return (
    <InputGroupContext value={{ size, disabled }}>
      <TextFieldBase
        {...props}
        size={size}
        disabled={disabled}
        // With the border, the addons are 4px from the edge of the pill.
        boxClassName="gap-0 px-[3px]"
        inputClassName={inputPadding[size]}
        startSlot={<Slot addon={leadingAddon} size={size} />}
        endSlot={<Slot addon={trailingAddon} size={size} />}
      />
    </InputGroupContext>
  );
}
