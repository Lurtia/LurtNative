import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useContext, useRef, type ComponentRef } from 'react';
import { Keyboard, View } from 'react-native';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnchoredPopup } from '../../../lib/anchored-popup';
import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { fade, layout, moveTransition, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { useSheetOnPhones } from '../../overlays/sheet/sheet-on-phones';
import { Text } from '../../typography/text';
import { touchSlop } from '../button/button-styles';
import { usePressState } from '../button/use-press-state';
import { pickerRole } from '../field/field-box';
import { OptionList } from '../select/option-list';
import { toSections, type SelectOptions } from '../select/options';
import { addonHeights, addonTextSizes, InputGroupContext } from './input-group-context';

export interface InputAddonSelectProps {
  options: SelectOptions;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** @default 'Select' */
  placeholder?: string;
  /** @default false */
  disabled?: boolean;
  /** As on `Select`. */
  sheetOnPhones?: boolean;
  className?: string;
  'aria-label': string;
}

const heights = { sm: 24, md: 32, lg: 40 };
const motion = fade('quick', 'fast');

/** A small select inside an `InputGroup`, such as a currency. */
export function InputAddonSelect({
  options,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  placeholder = 'Select',
  disabled: disabledProp = false,
  sheetOnPhones,
  className,
  'aria-label': ariaLabel,
}: InputAddonSelectProps) {
  const group = useContext(InputGroupContext);
  const disabled = group.disabled || disabledProp;
  const [value, setValue] = useControllableState<string | null>(
    valueProp,
    defaultValue,
    onValueChange as (next: string | null) => void,
  );
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const asSheet = useSheetOnPhones(sheetOnPhones, open);
  const reduced = useReducedMotion();
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const { pressed, handlers } = usePressState();
  const chevron = useColor(disabled ? 'disabled-text' : 'text-muted');
  const sections = toSections(options);
  const picked = sections.flatMap((section) => section.options).find((o) => o.value === value);
  const text = picked?.label ?? placeholder;
  const slop = touchSlop(heights[group.size]);

  const list = (
    <OptionList
      sections={sections}
      selected={value === null ? [] : [value]}
      multiple={false}
      rich={false}
      emptyMessage="No options"
      onPick={(next) => {
        setValue(next);
        setOpen(false);
      }}
    />
  );

  return (
    <View ref={trigger} collapsable={false}>
      <AnimatedPressable
        {...handlers}
        accessibilityRole={pickerRole}
        aria-label={ariaLabel}
        accessibilityValue={{ text }}
        accessibilityState={{ expanded: open, disabled }}
        aria-expanded={open}
        aria-disabled={disabled}
        disabled={disabled}
        hitSlop={{ top: slop, bottom: slop }}
        onPress={() => {
          Keyboard.dismiss();
          setOpen(true);
        }}
        layout={layout('quick')}
        className={cn(
          'flex-row items-center gap-1 rounded-control ps-3 pe-2',
          addonHeights[group.size],
          disabled ? 'bg-row/0' : pressed || open ? 'bg-row-hover' : 'bg-row',
          className,
        )}
        style={stateTransition(['backgroundColor'], pressed)}
      >
        <LayoutAnimationConfig skipEntering>
          <AnimatedView key={text} entering={motion.entering} exiting={motion.exiting}>
            <Text
              size={addonTextSizes[group.size]}
              tone={disabled ? 'disabled' : 'default'}
              numberOfLines={1}
            >
              {text}
            </Text>
          </AnimatedView>
        </LayoutAnimationConfig>
        <AnimatedView
          style={[
            { transform: [{ rotate: open ? '180deg' : '0deg' }] },
            moveTransition(['transform'], 'quick', reduced),
          ]}
        >
          <ChevronDown size={14} color={chevron} />
        </AnimatedView>
      </AnimatedPressable>
      {asSheet ? (
        <BottomPanel open={open && !disabled} onOpenChange={setOpen} contentClassName="px-2">
          {list}
        </BottomPanel>
      ) : (
        <AnchoredPopup open={open && !disabled} onOpenChange={setOpen} anchor={trigger}>
          {list}
        </AnchoredPopup>
      )}
    </View>
  );
}
