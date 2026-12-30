export interface TimeLabels {
  hour: string;
  minute: string;
  period: string;
  presets: string;
  slots: string;
  noSlots: string;
}

export const withDefaults = (labels: Partial<TimeLabels> | undefined): TimeLabels => ({
  hour: 'Hour',
  minute: 'Minute',
  period: 'AM or PM',
  presets: 'Suggested times',
  slots: 'Available times',
  noSlots: 'No times available',
  ...labels,
});
