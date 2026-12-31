import { render } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Calendar } from '../components/forms/date-picker';
import { TextField } from '../components/forms/text-field';

// The preset runs as iOS does.
test('says on iOS what a live region says on Android', async () => {
  const said = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const view = await render(<TextField label="Email" />);
  expect(said).not.toHaveBeenCalled();

  await view.rerender(<TextField label="Email" error="Enter an email" />);
  expect(said).toHaveBeenLastCalledWith('Enter an email');
  said.mockRestore();
});

test('says the month a calendar turns to, not the one it opens on', async () => {
  const said = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const calendar = (month: number) => <Calendar locale="en-US" month={new Date(2026, month, 1)} />;
  const view = await render(calendar(0), { wrapper: GestureHandlerRootView });
  expect(said).not.toHaveBeenCalled();

  await view.rerender(calendar(1));
  expect(said).toHaveBeenLastCalledWith('February 2026');
  said.mockRestore();
});
