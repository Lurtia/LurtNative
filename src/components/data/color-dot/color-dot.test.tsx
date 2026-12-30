import { render, screen } from '@testing-library/react-native';

import { ColorDot } from './color-dot';

test('is out of reach of a screen reader without a name', async () => {
  await render(<ColorDot testID="dot" color="#7c3aed" />);

  expect(screen.queryByTestId('dot')).not.toBeOnTheScreen();
  expect(screen.getByTestId('dot', { includeHiddenElements: true })).toHaveStyle({
    backgroundColor: '#7c3aed',
  });
});

test('is an image when it is named', async () => {
  await render(<ColorDot aria-label="Online" />);

  expect(screen.getByRole('image', { name: 'Online' })).toBeOnTheScreen();
});
