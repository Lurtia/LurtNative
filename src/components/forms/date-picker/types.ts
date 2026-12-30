export interface DateRange {
  start: Date;
  end: Date;
}

/** A range that may still want its end. */
export interface DateRangeSelection {
  start: Date;
  end: Date | null;
}

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DatePickerLabels {
  previousMonth: string;
  nextMonth: string;
  today: string;
  rangeStart: string;
  rangeEnd: string;
  selectStart: string;
  selectEnd: string;
  dayCount: (count: number) => string;
  apply: string;
  cancel: string;
}

export const withDefaults = (labels: Partial<DatePickerLabels> | undefined): DatePickerLabels => ({
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  today: 'Today',
  rangeStart: 'start of range',
  rangeEnd: 'end of range',
  selectStart: 'Select a start date',
  selectEnd: 'Select an end date',
  dayCount: (count) => (count === 1 ? '1 day' : `${count} days`),
  apply: 'Apply',
  cancel: 'Cancel',
  ...labels,
});
