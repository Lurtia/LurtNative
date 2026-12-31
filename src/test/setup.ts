jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@gorhom/bottom-sheet', () => require('./bottom-sheet'));
// There is no stylesheet here, so theme colours come from the tokens.
jest.mock('uniwind', () => ({
  ...jest.requireActual('uniwind'),
  useCSSVariable: () => undefined,
}));
// Tests ask for the roles of checkboxes and radio buttons, which iOS shows as buttons.
// `lib/choice-role.test.tsx` checks what a device gets.
jest.mock('../lib/native-roles', () => ({ choicesAreButtons: () => false }));
