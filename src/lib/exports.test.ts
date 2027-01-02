import type {
  CalendarBaseProps,
  ChoiceTextProps,
  OverlayAlign,
  TimeLimits,
  ToastTone,
} from '../index';

// Checked by `tsc`: a type that is not exported fails the build of this file.
test('lets an app name the types its props are made of', () => {
  const named: [CalendarBaseProps, ChoiceTextProps, OverlayAlign, TimeLimits, ToastTone] = [
    { disabled: true },
    { label: 'Name' },
    'start',
    { min: '09:00' },
    'danger',
  ];
  expect(named).toHaveLength(5);
});
