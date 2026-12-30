import { fireEvent, render, screen } from '@testing-library/react-native';
import { useRef, type ComponentRef } from 'react';
import { Keyboard, StyleSheet, Text, View } from 'react-native';

import { placePopup } from '../test/popup';
import { AnchoredPopup } from './anchored-popup';

const hidden = { includeHiddenElements: true };

function Field() {
  const anchor = useRef<ComponentRef<typeof View>>(null);
  return (
    <View ref={anchor}>
      <AnchoredPopup open onOpenChange={() => {}} anchor={anchor}>
        <Text>Choices</Text>
      </AnchoredPopup>
    </View>
  );
}

/** A screen 844 high, with a field 44 high at 100, and a popup first 200 high. */
async function open(contentHeight: number) {
  await render(<Field />);
  await placePopup(200);
  const scroll = screen.getByTestId('popup-scroll', hidden);
  await fireEvent(scroll, 'layout', { nativeEvent: { layout: { width: 358, height: 184 } } });
  await fireEvent(scroll, 'contentSizeChange', 358, contentHeight);
}
const popup = () => StyleSheet.flatten(screen.getByTestId('popup', hidden).props.style);

afterEach(() => jest.restoreAllMocks());

test('takes its height from what it holds, and moves to a new one', async () => {
  await open(184);
  expect(popup()).toMatchObject({ top: 152, height: 200 });

  await fireEvent(screen.getByTestId('popup-scroll', hidden), 'contentSizeChange', 358, 60);

  expect(popup()).toMatchObject({ top: 152, height: 76 });
  expect(popup()).toHaveProperty('transitionProperty', ['opacity', 'transform', 'top', 'height']);
});

test('covers its field rather than be cut by the keyboard', async () => {
  jest.spyOn(Keyboard, 'metrics').mockReturnValue({ height: 500 } as never);

  await open(300);

  // Over the keyboard, whole: 844 - 500 - 8 - 316.
  expect(popup()).toMatchObject({ top: 20, height: 316 });
});
