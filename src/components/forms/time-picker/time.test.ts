import { formatTime, fromMinutes, isAllowed, nearestAllowed, toMinutes } from './time';

test('reads and writes a time', () => {
  expect(toMinutes('14:30')).toBe(870);
  expect(toMinutes('24:00')).toBeNull();
  expect(fromMinutes(545)).toBe('09:05');
  expect(formatTime(870, 'h12')).toBe('2:30 PM');
  expect(formatTime(5, 'h12')).toBe('12:05 AM');
});

test('keeps to its limits, over midnight too', () => {
  expect(isAllowed(toMinutes('23:00')!, { min: '22:00', max: '02:00' })).toBe(true);
  expect(isAllowed(toMinutes('12:00')!, { min: '22:00', max: '02:00' })).toBe(false);
  expect(nearestAllowed(toMinutes('08:00')!, { min: '09:15' }, [0, 15, 30, 45])).toBe(555);
});
