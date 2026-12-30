import { render, screen } from '@testing-library/react-native';
import { Keyboard, Text } from 'react-native';

import { useKeyboardHeight } from './use-keyboard-height';

function Height() {
  return <Text>{useKeyboardHeight()}</Text>;
}

test('knows a keyboard that was up before it', async () => {
  jest
    .spyOn(Keyboard, 'metrics')
    .mockReturnValue({ screenX: 0, screenY: 500, width: 400, height: 300 });

  await render(<Height />);

  expect(screen.getByText('300')).toBeOnTheScreen();
});
