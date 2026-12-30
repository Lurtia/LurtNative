import { render, screen } from '@testing-library/react-native';
import { Text, TextInput } from 'react-native';

import { KeyboardAvoidingContainer } from './keyboard-avoiding-container';
import { SafeArea } from './safe-area';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }),
}));

const styleOf = (id: string) =>
  Object.assign({}, ...[screen.getByTestId(id).props.style].flat(Infinity));

test('pads the edges it is asked to keep clear', async () => {
  await render(<SafeArea testID="safe" edges={['top']} />);
  expect(styleOf('safe')).toMatchObject({ paddingTop: 47, paddingBottom: 0 });
});

test('keeps all four by default', async () => {
  await render(<SafeArea testID="safe" />);
  expect(styleOf('safe')).toMatchObject({ paddingTop: 47, paddingBottom: 34 });
});

test('holds its content and footer', async () => {
  await render(
    <KeyboardAvoidingContainer footer={<Text>Send</Text>}>
      <TextInput aria-label="Message" />
    </KeyboardAvoidingContainer>,
  );
  expect(screen.getByLabelText('Message')).toBeOnTheScreen();
  expect(screen.getByText('Send')).toBeOnTheScreen();
});
