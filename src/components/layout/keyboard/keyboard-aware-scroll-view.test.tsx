import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useContext } from 'react';
import { Keyboard, Pressable, ScrollView } from 'react-native';

import { RevealContext } from '../../../lib/reveal';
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

test('scrolls by what an editor grew once the keyboard would cover it', async () => {
  jest.useFakeTimers();
  jest.spyOn(Keyboard, 'isVisible').mockReturnValue(true);
  jest
    .spyOn(Keyboard, 'metrics')
    .mockReturnValue({ screenX: 0, screenY: 500, width: 400, height: 300 });
  const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => {});
  const bottom = { at: 480 };
  function Editor() {
    const reveal = useContext(RevealContext);
    const view = {
      measureInWindow: (done: (x: number, y: number, width: number, height: number) => void) =>
        done(0, bottom.at - 100, 300, 100),
    };
    return <Pressable testID="grow" onPress={() => reveal?.(view as never, 20)} />;
  }
  await render(
    <KeyboardAwareScrollView>
      <Editor />
    </KeyboardAwareScrollView>,
  );
  const grow = async () => {
    await fireEvent.press(screen.getByTestId('grow'));
    await act(() => jest.advanceTimersByTime(300));
  };

  await grow();
  expect(scrollTo).not.toHaveBeenCalled();
  bottom.at = 500;
  await grow();
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 12, animated: true });
  bottom.at = 700;
  await grow();
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 32, animated: true });
  jest.useRealTimers();
});
