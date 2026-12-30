import { render, screen } from '@testing-library/react-native';

import { Text } from '../../typography/text';
import { KeyboardAwareScrollView } from './keyboard-aware-scroll-view';

test('scrolls its content and lets taps through while the keyboard is open', async () => {
  await render(
    <KeyboardAwareScrollView testID="scroll">
      <Text>Form</Text>
    </KeyboardAwareScrollView>,
  );

  expect(screen.getByText('Form')).toBeOnTheScreen();
  expect(screen.getByTestId('scroll').props.keyboardShouldPersistTaps).toBe('handled');
});
