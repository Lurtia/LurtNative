import { render, screen } from '@testing-library/react-native';
import { Keyboard, Platform, Text } from 'react-native';
import * as SafeAreaContext from 'react-native-safe-area-context';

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

test('counts the navigation bar in on Android', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest
    .spyOn(SafeAreaContext, 'useSafeAreaInsets')
    .mockReturnValue({ top: 0, bottom: 24, left: 0, right: 0 });
  jest
    .spyOn(Keyboard, 'metrics')
    .mockReturnValue({ screenX: 0, screenY: 500, width: 400, height: 300 });

  await render(<Height />);

  expect(screen.getByText('324')).toBeOnTheScreen();
});
