import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import type { PickedFile } from '../../../lib/files';
import { PictureField } from './picture-field';

const photo: PickedFile = {
  uri: 'file://me.jpg',
  name: 'me.jpg',
  size: 10,
  mimeType: 'image/jpeg',
};
const press = (name: string) =>
  act(async () => fireEvent.press(screen.getByRole('button', { name })));

test('picks, shows and removes a picture', async () => {
  const onValueChange = jest.fn();
  await render(
    <PictureField
      label="Profile photo"
      alt="Your photo"
      picker={{ library: async () => [photo] }}
      onValueChange={onValueChange}
    />,
  );

  await press('Upload photo');
  expect(screen.getByRole('image', { name: 'Your photo' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Change photo' })).toBeOnTheScreen();

  await press('Remove');
  expect(onValueChange.mock.calls).toEqual([[photo], [null]]);
  expect(screen.getByRole('button', { name: 'Upload photo' })).toBeOnTheScreen();
});

test('says why a file was not taken, and when nothing can be opened', async () => {
  const view = await render(<PictureField maxSize={5} picker={{ library: async () => [photo] }} />);
  await press('Upload photo');
  expect(screen.getByRole('alert')).toHaveTextContent('This file is too large');

  await view.rerender(
    <PictureField picker={{ library: async () => Promise.reject(new Error('denied')) }} />,
  );
  await press('Upload photo');
  expect(screen.getByText(/Check the permissions/)).toBeOnTheScreen();
});

test('cannot be changed while disabled', async () => {
  await render(<PictureField disabled value="https://example.com/a.jpg" />);

  expect(screen.getByRole('button', { name: 'Change photo' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
});

test('fades the picture in once it has loaded, not before', async () => {
  const fade = jest.spyOn(Reanimated, 'withTiming');
  const view = await render(<PictureField initials="AL" value="https://example.com/a.jpg" />);
  const image = view.root!.queryAll((node) => node.type === 'Image')[0]!;
  expect(StyleSheet.flatten(image.parent!.props.style).opacity).toBe(0);
  fade.mockClear();

  await fireEvent(image, 'load');

  expect(fade).toHaveBeenCalledWith(1, expect.anything());
  fade.mockRestore();
});
