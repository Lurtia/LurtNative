import { matchRanges } from './match-ranges';

test('finds every place, whatever the case and accents', () => {
  expect(matchRanges('Łódź and lodz', 'lodz')).toEqual([
    [0, 4],
    [9, 13],
  ]);
});

test('finds nothing for no text or no match', () => {
  expect(matchRanges('Settings', '')).toEqual([]);
  expect(matchRanges('Settings', 'x')).toEqual([]);
});
