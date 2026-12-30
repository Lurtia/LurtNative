import { render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { Spinner } from './spinner';

test('is named and says that it loads', async () => {
  const say = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<Spinner label="Saving" />);

  expect(screen.getByRole('progressbar', { name: 'Saving' })).toBeOnTheScreen();
  expect(say).toHaveBeenCalledWith('Saving');
});

test('can be kept from screen readers', async () => {
  await render(<Spinner label={null} testID="quiet" />);
  expect(screen.queryByTestId('quiet')).not.toBeOnTheScreen();
  expect(screen.getByTestId('quiet', { includeHiddenElements: true })).toBeOnTheScreen();
});
