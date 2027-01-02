// Stands in for the native modules that Lurt Native draws with.
require('react-native-gesture-handler/jestSetup');
jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated', () => {
  const mock = require('react-native-reanimated/mock');
  // What the mock of some versions leaves out.
  return {
    ...mock,
    cubicBezier: mock.cubicBezier ?? (() => ({})),
    useReducedMotion: mock.useReducedMotion ?? (() => false),
    useFrameCallback: mock.useFrameCallback ?? (() => ({ setActive: () => {} })),
    LayoutAnimationConfig: mock.LayoutAnimationConfig ?? (({ children }) => children),
  };
});
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
// A sheet shows only while it is open; the mock of its own draws them all.
jest.mock('@gorhom/bottom-sheet', () => require('../lib/test/bottom-sheet.js'));
// There is no stylesheet here, so theme colours come from the tokens.
jest.mock('uniwind', () => ({
  ...jest.requireActual('uniwind'),
  useCSSVariable: () => undefined,
}));
// Tests ask for the roles of checkboxes and radio buttons, which iOS shows as buttons.
jest.mock('../lib/lib/native-roles.js', () => ({ choicesAreButtons: () => false }));
