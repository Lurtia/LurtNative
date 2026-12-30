// The app of the README in Jest, set up with `@lurtia/lurt-native/jest`.
import { expect, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import App from './App';

test('saves, and opens the sheet', async () => {
  await render(<App />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Saved')).toBeOnTheScreen();

  expect(screen.queryByText('Share project')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Share' }));
  expect(await screen.findByText('Share project')).toBeOnTheScreen();
});
