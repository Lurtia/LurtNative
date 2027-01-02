import Clock from 'lucide-react-native/icons/clock';

import { useControllableState } from '../../../lib/use-controllable-state';
import { PickerField, type PickerFieldProps } from '../field/picker-field';
import { cycleOf, formatTime, toMinutes } from './time';
import { TimePicker, type TimeOptions } from './time-picker';

export interface TimeFieldProps extends TimeOptions, PickerFieldProps {
  /** `'HH:mm'`, or `null`. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * `sheet` comes up from the bottom edge on a phone. Wins over `sheetOnPhones`.
   * @default 'popover', or what a `SheetOnPhonesProvider` around it says
   */
  popup?: 'popover' | 'sheet';
  /** @default 'Select a time' */
  placeholder?: string;
}

/** A field that picks a time of day from a `TimePicker`. */
export function TimeField({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  popup,
  placeholder = 'Select a time',
  type = 'wheel',
  min,
  max,
  isTimeDisabled,
  minuteStep,
  hourCycle,
  locale,
  slots,
  presets,
  labels,
  ...field
}: TimeFieldProps) {
  const [value, setValue] = useControllableState<string | null>(
    valueProp,
    defaultValue,
    onValueChange,
  );
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const minutes = toMinutes(value);
  const cycle = hourCycle ?? cycleOf(locale);

  return (
    <PickerField
      {...field}
      open={open}
      onOpenChange={setOpen}
      icon={<Clock />}
      text={minutes === null ? '' : formatTime(minutes, cycle)}
      placeholder={placeholder}
      // A wheel of 240px or three slots of 84px, and 16px on either side.
      popupWidth={type === 'slots' ? 300 : type === 'wheel' && cycle === 'h12' ? 292 : 272}
      popupHeight={400}
      {...(popup !== undefined && { sheetOnPhones: popup === 'sheet' })}
    >
      <TimePicker
        variant="plain"
        type={type}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          // A slot is the whole answer.
          if (type === 'slots') setOpen(false);
        }}
        readOnly={field.readOnly}
        hourCycle={cycle}
        {...(min !== undefined && { min })}
        {...(max !== undefined && { max })}
        {...(isTimeDisabled && { isTimeDisabled })}
        {...(minuteStep !== undefined && { minuteStep })}
        {...(locale !== undefined && { locale })}
        {...(slots && { slots })}
        {...(presets && { presets })}
        {...(labels && { labels })}
      />
    </PickerField>
  );
}
