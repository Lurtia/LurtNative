import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/** The height of the keyboard, so that what is at the bottom can stay above it. */
export function useKeyboardHeight() {
  // It may be up already: a list that opens from the next field is told nothing.
  const [height, setHeight] = useState(() => Keyboard.metrics()?.height ?? 0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      setHeight(event.endCoordinates.height),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setHeight(0),
    );
    // One that was on its way as this mounted.
    const shown = Keyboard.addListener('keyboardDidShow', (event) =>
      setHeight(event.endCoordinates.height),
    );
    return () => {
      shown.remove();
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}
