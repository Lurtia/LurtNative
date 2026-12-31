import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * How far up from the bottom of the screen the keyboard reaches, so that what is
 * at the bottom can stay above it. `0` while there is none.
 */
export function useKeyboardHeight() {
  const insets = useSafeAreaInsets();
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
  // Android measures its keyboard from the top of the navigation bar.
  return height > 0 && Platform.OS === 'android' ? height + insets.bottom : height;
}
