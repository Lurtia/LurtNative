import { formatNumber, parseNumber, stepped } from './number';

test('steps without float noise, and stops at the limits', () => {
  expect(stepped(0.2, 1, { step: 0.1, snap: false })).toBe(0.3);
  expect(stepped(10, 1, { step: 5, snap: false, max: 12 })).toBe(12);
  expect(stepped(null, -1, { step: 1, snap: false, min: 3 })).toBe(3);
});

test('snaps to the multiples of the step', () => {
  expect(stepped(7, 1, { step: 5, snap: true })).toBe(10);
  expect(stepped(7, -1, { step: 5, snap: true })).toBe(5);
  expect(stepped(10, -1, { step: 5, snap: true })).toBe(5);
});

test('reads what it wrote, in the marks of the locale', () => {
  const euros = { style: 'currency', currency: 'EUR' } as const;
  const written = formatNumber(1234.5, 'de-DE', euros);
  expect(parseNumber(written, 'de-DE', euros)).toBe(1234.5);
  expect(parseNumber('-3', 'en-US', undefined)).toBe(-3);
  expect(parseNumber('50 %', 'en-US', { style: 'percent' })).toBe(0.5);
  expect(parseNumber('', 'en-US', undefined)).toBeNull();
});
