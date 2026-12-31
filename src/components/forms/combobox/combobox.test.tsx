import { fireEvent, render, screen, userEvent, within } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { placePopup } from '../../../test/popup';
import { PortalHost } from '../../../lib/portal';
import { Button } from '../button/button';
import { OverlayModal } from '../../overlays/shared/overlay-modal';
import { Combobox } from './combobox';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 390, height: 844, scale: 2, fontScale: 1 }),
}));

const options = [
  { value: 'oak', label: 'Oak' },
  { value: 'ash', label: 'Ash' },
  { value: 'elm', label: 'Elm', disabled: true },
];

const input = () => screen.getByLabelText('Wood');
const row = (name: string) => screen.getByRole('checkbox', { name });
const open = async () => {
  await fireEvent(input(), 'focus');
  await placePopup();
};

test('picks several and shows them as chips', async () => {
  const onValueChange = jest.fn();
  await render(<Combobox label="Wood" options={options} onValueChange={onValueChange} />);
  await open();

  await fireEvent.press(row('Oak'));
  await fireEvent.press(row('Ash'));
  expect(onValueChange).toHaveBeenLastCalledWith(['oak', 'ash']);

  await fireEvent.press(screen.getByRole('button', { name: 'Remove Oak' }));
  expect(onValueChange).toHaveBeenLastCalledWith(['ash']);
});

test('filters by what is typed, and says when nothing matches', async () => {
  await render(<Combobox aria-label="Wood" options={options} />);
  await open();

  await fireEvent.changeText(input(), 'as');
  expect(row('Ash')).toBeOnTheScreen();
  expect(screen.queryByRole('checkbox', { name: 'Oak' })).not.toBeOnTheScreen();

  await fireEvent.changeText(input(), 'xyz');
  expect(screen.getByText('No results')).toBeOnTheScreen();
});

test('offers to create what no option is called', async () => {
  const onCreate = jest.fn();
  await render(<Combobox aria-label="Wood" options={options} onCreate={onCreate} />);
  await open();

  await fireEvent.changeText(input(), 'Yew');
  await fireEvent.press(screen.getByRole('button', { name: 'Create “Yew”' }));

  expect(onCreate).toHaveBeenCalledWith('Yew');
});

test('with one value puts the name in the input, and drops it when emptied', async () => {
  const onValueChange = jest.fn();
  await render(
    <Combobox aria-label="Wood" multiple={false} options={options} onValueChange={onValueChange} />,
  );
  await open();

  await fireEvent.press(screen.getByRole('radio', { name: 'Oak' }));
  expect(input()).toHaveDisplayValue('Oak');
  expect(onValueChange).toHaveBeenLastCalledWith('oak');

  await fireEvent(input(), 'focus');
  await fireEvent.changeText(input(), '');
  await fireEvent(input(), 'blur');
  expect(onValueChange).toHaveBeenLastCalledWith(null);
});

test('draws its list in the window of a dialog, not behind it', async () => {
  await render(
    <PortalHost>
      <OverlayModal open onRequestClose={() => {}}>
        <Combobox aria-label="Wood" options={options} />
      </OverlayModal>
    </PortalHost>,
  );
  await open();

  expect(within(screen.getByTestId('overlay')).getByRole('checkbox', { name: 'Oak' })).toBeTruthy();
});

test('lets a screen reader remove a chip of the field that opens a sheet', async () => {
  const onValueChange = jest.fn();
  await render(
    <PortalHost>
      <Combobox
        aria-label="Wood"
        sheetOnPhones
        options={options}
        defaultValue={['oak', 'ash']}
        onValueChange={onValueChange}
      />
    </PortalHost>,
  );

  const field = screen.getByLabelText('Wood');
  expect(field.props.accessibilityActions).toContainEqual({
    name: 'remove:oak',
    label: 'Remove Oak',
  });
  await fireEvent(field, 'accessibilityAction', { nativeEvent: { actionName: 'remove:oak' } });
  expect(onValueChange).toHaveBeenLastCalledWith(['ash']);
});

test('tells of the text a pick leaves after the render, and only once', async () => {
  const errors = jest.spyOn(console, 'error');
  const heard = jest.fn();
  function Search() {
    const [query, setQuery] = useState('');
    const [value, setValue] = useState<string | null>(null);
    return (
      <>
        <Combobox
          multiple={false}
          label="Fruit"
          options={[{ label: 'Apple', value: 'apple' }]}
          value={value}
          onValueChange={setValue}
          onInputValueChange={(next) => {
            heard(next);
            setQuery(next);
          }}
        />
        <Text>{`query:${query}`}</Text>
        <Button onPress={() => setValue('apple')}>Choose</Button>
      </>
    );
  }
  await render(<Search />);
  await userEvent.setup().press(screen.getByRole('button', { name: 'Choose' }));

  expect(screen.getByText('query:Apple')).toBeOnTheScreen();
  expect(heard.mock.calls).toEqual([['Apple']]);
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

test('starts a new search over the name of the one pick', async () => {
  await render(
    <Combobox
      multiple={false}
      label="Fruit"
      defaultValue="apple"
      options={[{ label: 'Apple', value: 'apple' }]}
    />,
  );
  expect(screen.getByLabelText('Fruit')).toHaveProp('selectTextOnFocus', true);
});
