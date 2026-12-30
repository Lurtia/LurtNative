import CalendarIcon from 'lucide-react-native/icons/calendar';

import { useControllableState } from '../../../lib/use-controllable-state';
import { PickerField, type PickerFieldProps } from '../field/picker-field';
import { Calendar, type CalendarOptions } from './calendar';
import { toDay } from './dates';
import type { DateRange, DateRangeSelection } from './types';

/** 280px of days and 16px on either side. */
const popupWidth = 312;
const popupHeight = 440;

export interface DatePickerOptions extends CalendarOptions, PickerFieldProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How the date is written. @default { day: 'numeric', month: 'long', year: 'numeric' } */
  formatOptions?: Intl.DateTimeFormatOptions;
}

export interface DatePickerProps extends DatePickerOptions {
  value?: Date | null;
  defaultValue?: Date | null;
  onValueChange?: (value: Date | null) => void;
  /** @default 'Select a date' */
  placeholder?: string;
}

export interface DateRangePickerProps extends DatePickerOptions {
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  onValueChange?: (value: DateRange | null) => void;
  /** Lets a range run over days that `isDateDisabled` refuses. @default false */
  allowUnavailableInRange?: boolean;
  /** @default 'Select dates' */
  placeholder?: string;
}

const long: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' };

/** Splits the props into those of the calendar and those of the field. */
function useDatePicker({
  month,
  defaultMonth,
  onMonthChange,
  min,
  max,
  isDateDisabled,
  weekStartsOn,
  locale,
  labels,
  today,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  formatOptions = long,
  ...field
}: DatePickerOptions) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const options: CalendarOptions = {
    ...(month && { month }),
    ...(defaultMonth && { defaultMonth }),
    ...(onMonthChange && { onMonthChange }),
    ...(min && { min }),
    ...(max && { max }),
    ...(isDateDisabled && { isDateDisabled }),
    ...(weekStartsOn !== undefined && { weekStartsOn }),
    ...(locale !== undefined && { locale }),
    ...(labels && { labels }),
    ...(today && { today }),
  };
  const format = new Intl.DateTimeFormat(locale, formatOptions);
  return { open, setOpen, options, field, format };
}

/** A field that picks a date from a calendar. */
export function DatePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  placeholder = 'Select a date',
  ...props
}: DatePickerProps) {
  const [value, setValue] = useControllableState<Date | null>(
    valueProp,
    defaultValue,
    onValueChange,
  );
  const { open, setOpen, options, field, format } = useDatePicker(props);

  return (
    <PickerField
      {...field}
      open={open}
      onOpenChange={setOpen}
      icon={<CalendarIcon />}
      // A date made of a text that was none is shown as no date.
      text={toDay(value) === null ? '' : format.format(value!)}
      placeholder={placeholder}
      popupWidth={popupWidth}
      popupHeight={popupHeight}
    >
      <Calendar
        {...options}
        variant="plain"
        readOnly={field.readOnly}
        value={value}
        onValueChange={(next) => {
          setValue(next);
          setOpen(false);
        }}
      />
    </PickerField>
  );
}

/** A field that picks a first and a last day. Apply takes them. */
export function DateRangePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  allowUnavailableInRange,
  placeholder = 'Select dates',
  ...props
}: DateRangePickerProps) {
  const [value, setValue] = useControllableState<DateRange | null>(
    valueProp,
    defaultValue,
    onValueChange,
  );
  const { open, setOpen, options, field, format } = useDatePicker(props);
  // Without `formatRange`, which Hermes does not have everywhere.
  const text =
    value && toDay(value.start) !== null && toDay(value.end) !== null
      ? `${format.format(value.start)} – ${format.format(value.end)}`
      : '';

  return (
    <PickerField
      {...field}
      open={open}
      onOpenChange={setOpen}
      icon={<CalendarIcon />}
      text={text}
      placeholder={placeholder}
      popupWidth={popupWidth}
      popupHeight={popupHeight}
    >
      <Calendar
        {...options}
        mode="range"
        confirm
        variant="plain"
        readOnly={field.readOnly}
        {...(allowUnavailableInRange !== undefined && { allowUnavailableInRange })}
        value={value as DateRangeSelection | null}
        onValueChange={(next) => {
          if (next.end) setValue({ start: next.start, end: next.end });
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      />
    </PickerField>
  );
}
