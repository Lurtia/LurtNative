/**
 * @jest-environment node
 */
const withLurt = require('../../jest');

test('adds what Lurt Native needs and keeps what the app set', () => {
  const config = withLurt({
    setupFiles: ['mine.js'],
    moduleNameMapper: { '^@/(.*)$': '<rootDir>/$1' },
    transformIgnorePatterns: ['node_modules/(?!react-native/)'],
  });

  expect(config.setupFiles).toEqual(['mine.js', require.resolve('../../jest/setup.cjs')]);
  expect(config.moduleNameMapper['^@/(.*)$']).toBe('<rootDir>/$1');
  const ignored = new RegExp(config.transformIgnorePatterns[0]);
  expect(ignored.test('/app/node_modules/@lurtia/lurt-native/lib/index.js')).toBe(false);
  expect(ignored.test('/app/node_modules/uniwind/src/index.ts')).toBe(false);
  expect(ignored.test('/app/node_modules/lodash/index.js')).toBe(true);
});

test('stands in front of the resolver of the preset', () => {
  const config = withLurt({ preset: '@react-native/jest-preset' });

  expect(config.resolver).toBe(require.resolve('../../jest/resolver.cjs'));
  expect(process.env.LURT_JEST_RESOLVER).toBe(
    require('@react-native/jest-preset/jest-preset').resolver,
  );
});
