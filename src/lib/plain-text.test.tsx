import { Text, View } from 'react-native';

import { readText } from './plain-text';

const Badge = () => <Text>New</Text>;

test.each([
  ['Role', 'Role'],
  [3, '3'],
  [['Save ', 3], 'Save 3'],
  [
    <>
      Role <Text>(optional)</Text>
    </>,
    'Role (optional)',
  ],
  [
    <View key="row">
      <Text>First</Text>
      <Text>Second</Text>
    </View>,
    'First Second',
  ],
  [
    <>
      Role <Text aria-hidden>*</Text>
    </>,
    'Role',
  ],
  // What a component draws is out of reach.
  [<Badge key="badge" />, undefined],
  [null, undefined],
  ['', undefined],
])('reads the text in %p', (node, text) => {
  expect(readText(node)).toBe(text);
});
