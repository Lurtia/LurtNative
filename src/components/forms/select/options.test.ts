import { matches, toSections } from './options';

const option = (value: string) => ({ value, label: value });

test('gathers options that follow each other without a group', () => {
  expect(
    toSections([option('a'), option('b'), { label: 'G', options: [option('c')] }, option('d')]),
  ).toEqual([
    { label: undefined, options: [option('a'), option('b')] },
    { label: 'G', options: [option('c')] },
    { label: undefined, options: [option('d')] },
  ]);
});

test('searches without minding case or accents', () => {
  expect(matches('Żółty', 'zol')).toBe(true);
  expect(matches('Łódź', 'lodz')).toBe(true);
  expect(matches('Red', ' RE ')).toBe(true);
  expect(matches('Red', 'blue')).toBe(false);
});
