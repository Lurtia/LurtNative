import { fireEvent, render, screen } from '@testing-library/react-native';

import { X } from 'lucide-react-native';

import { placePopup } from '../../../test/popup';
import { InputAddon } from './input-addon';
import { InputAddonButton, InputAddonIconButton } from './input-addon-button';
import { InputAddonSelect } from './input-addon-select';
import { InputGroup } from './input-group';

test('puts its addons beside the input', async () => {
  const onPress = jest.fn();
  await render(
    <InputGroup
      label="Link"
      leadingAddon={<InputAddon>https://</InputAddon>}
      trailingAddon={<InputAddonButton onPress={onPress}>Copy</InputAddonButton>}
    />,
  );

  expect(screen.getByText('https://')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Copy' }));
  expect(onPress).toHaveBeenCalled();
  expect(screen.getByLabelText('Link')).toBeOnTheScreen();
});

test('disables its addons with itself', async () => {
  await render(
    <InputGroup
      aria-label="Price"
      disabled
      trailingAddon={
        <InputAddonIconButton aria-label="Clear">
          <X />
        </InputAddonIconButton>
      }
    />,
  );

  expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
});

test('picks a value in its select', async () => {
  const onValueChange = jest.fn();
  await render(
    <InputGroup
      aria-label="Price"
      trailingAddon={
        <InputAddonSelect
          aria-label="Currency"
          defaultValue="eur"
          onValueChange={onValueChange}
          options={[
            { value: 'eur', label: 'EUR' },
            { value: 'pln', label: 'PLN' },
          ]}
        />
      }
    />,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Currency' }));
  await placePopup();
  await fireEvent.press(screen.getByRole('radio', { name: 'PLN' }));

  expect(onValueChange).toHaveBeenCalledWith('pln');
  expect(
    screen.getByRole('button', { name: 'Currency', includeHiddenElements: true }).props
      .accessibilityValue,
  ).toEqual({ text: 'PLN' });
});
