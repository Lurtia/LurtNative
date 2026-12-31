import { act, render, screen } from '@testing-library/react-native';
import { useRef, type ComponentRef } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { placePopup } from '../test/popup';
import { FloatingPopup } from './floating-popup';
import { PortalHost } from './portal';

const hidden = { includeHiddenElements: true };

function Field({ open }: { open: boolean }) {
  const anchor = useRef<ComponentRef<typeof View>>(null);
  return (
    <PortalHost>
      <View ref={anchor}>
        <FloatingPopup open={open} onClose={() => {}} anchor={anchor}>
          <Text>Choices</Text>
        </FloatingPopup>
      </View>
    </PortalHost>
  );
}

test('knows of a keyboard that set off before it opened', async () => {
  const listeners: ((event: unknown) => void)[] = [];
  jest.spyOn(Keyboard, 'addListener').mockImplementation((name, listener) => {
    if (name === 'keyboardWillShow') listeners.push(listener as (event: unknown) => void);
    return { remove: () => {} } as never;
  });
  const view = await render(<Field open={false} />);
  await act(() => listeners.forEach((hear) => hear({ endCoordinates: { height: 500 } })));

  await view.rerender(<Field open />);
  await placePopup(200);

  // What is left under the field, over the keyboard.
  expect(StyleSheet.flatten(screen.getByTestId('popup', hidden).props.style).height).toBe(184);
});
