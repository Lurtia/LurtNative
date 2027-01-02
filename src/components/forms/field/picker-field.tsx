import { useRef, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Keyboard, View, type StyleProp, type ViewStyle } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnchoredPopup } from '../../../lib/anchored-popup';
import { AnimatedView } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { useSheetOnPhones } from '../../overlays/sheet/sheet-on-phones';
import { Text } from '../../typography/text';
import { FieldBox, pickerRole } from './field-box';
import { useFieldControl } from './field-context';
import { fieldHint, FieldFrame, type FieldProps } from './field-frame';
import { fieldSizes, fieldTextSizes, type FieldSize } from './field-styles';
import { LoadingLine } from './loading-line';

/** What the fields that open a picker share. */
export interface PickerFieldProps extends FieldProps {
  /** 32, 40 or 48px high; on a touch screen the first two are 44px. @default 'sm' */
  size?: FieldSize;
  /** @default false */
  disabled?: boolean;
  /** Shows the value; the picker lets it be looked at, not changed. @default false */
  readOnly?: boolean;
  /** Goes on the outermost element. */
  className?: string;
  /** Goes on the outermost element. */
  style?: StyleProp<ViewStyle>;
  /** The field that is pressed. */
  ref?: Ref<ComponentRef<typeof View>>;
  /** Goes on the popover, or the content of the sheet. */
  popupClassName?: string;
  /**
   * On a screen narrower than 640px, the picker comes up as a sheet from the
   * bottom edge instead of opening under the field.
   * @default false, or what a `SheetOnPhonesProvider` around it says
   */
  sheetOnPhones?: boolean;
  /** Name of the field when there is no `label`. */
  'aria-label'?: string;
  testID?: string;
}

const motion = fade('quick', 'fast');

/**
 * A pill with an icon and a value that opens a picker under itself, or in a
 * sheet. It looks like the field of a select.
 */
export function PickerField({
  open,
  onOpenChange,
  icon,
  text,
  placeholder,
  popupWidth,
  popupHeight,
  children,
  size = 'sm',
  label,
  helper,
  error,
  loading: loadingProp,
  loadingLabel = 'Loading',
  disabled: disabledProp = false,
  className,
  style,
  ref,
  popupClassName,
  sheetOnPhones,
  'aria-label': ariaLabel,
  testID,
}: PickerFieldProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon: ReactNode;
  /** The value as text; empty when nothing is picked. */
  text: string;
  placeholder: string;
  popupWidth: number;
  popupHeight: number;
  /** The picker. */
  children: ReactNode;
}) {
  const field = useRef<ComponentRef<typeof View>>(null);
  const asSheet = useSheetOnPhones(sheetOnPhones, open);
  const control = useFieldControl({
    name: ariaLabel ?? readText(label),
    hint: fieldHint({ helper, error }),
    invalid: present(error),
    disabled: disabledProp,
    loading: loadingProp,
  });
  const { disabled, loading } = control;
  const color = useColor(disabled ? 'disabled-text' : 'text-muted');
  const sizing = fieldSizes[size];
  const shown = text || placeholder;

  return (
    <FieldFrame
      className={className}
      style={style}
      label={label}
      helper={helper}
      error={error}
      disabled={disabled}
    >
      <View ref={field} collapsable={false}>
        <FieldBox
          ref={ref}
          testID={testID}
          size={size}
          focused={open}
          invalid={control.invalid}
          disabled={disabled}
          accessibilityRole={pickerRole}
          accessibilityLabel={control.label}
          accessibilityValue={{ text: shown }}
          accessibilityHint={control.hint}
          accessibilityState={{ expanded: open, disabled, busy: loading }}
          aria-expanded={open}
          aria-busy={loading}
          aria-disabled={disabled}
          onPress={() => {
            Keyboard.dismiss();
            onOpenChange(true);
          }}
        >
          <View aria-hidden>{renderIcon(icon, { size: sizing.icon, color })}</View>
          <View className="min-w-0 flex-1">
            {/* A new value cross-fades with the old one in the same spot. */}
            <LayoutAnimationConfig skipEntering>
              <AnimatedView key={text} entering={motion.entering} exiting={motion.exiting}>
                <Text
                  numberOfLines={1}
                  size={fieldTextSizes[size]}
                  tone={disabled ? 'disabled' : text ? 'default' : 'muted'}
                >
                  {shown}
                </Text>
              </AnimatedView>
            </LayoutAnimationConfig>
          </View>
          <LoadingLine loading={loading} label={loadingLabel} />
        </FieldBox>
      </View>
      {asSheet ? (
        <BottomPanel
          open={open && !disabled}
          onOpenChange={onOpenChange}
          contentClassName={cn('items-center', popupClassName)}
        >
          {children}
        </BottomPanel>
      ) : (
        <AnchoredPopup
          open={open && !disabled}
          onOpenChange={onOpenChange}
          anchor={field}
          width={popupWidth}
          maxHeight={popupHeight}
          className={cn('p-0', popupClassName)}
        >
          {children}
        </AnchoredPopup>
      )}
    </FieldFrame>
  );
}
