import { fireEvent, render, screen } from '@testing-library/react-native';

import { Checkbox } from '../checkbox/checkbox';
import { CheckboxGroup } from './checkbox-group';
import { CheckboxTile } from './checkbox-tile';

const box = (name: string) => screen.getByRole('checkbox', { name });

test('keeps the values of its checked boxes', async () => {
  const onValueChange = jest.fn();
  await render(
    <CheckboxGroup label="Toppings" onValueChange={onValueChange}>
      <Checkbox value="basil" label="Basil" />
      <Checkbox value="olives" label="Olives" />
    </CheckboxGroup>,
  );

  await fireEvent.press(box('Olives'));
  await fireEvent.press(box('Basil'));
  await fireEvent.press(box('Olives'));

  expect(onValueChange.mock.calls).toEqual([[['olives']], [['olives', 'basil']], [['basil']]]);
});

test('ticks, dashes and empties the parent with its children', async () => {
  await render(
    <CheckboxGroup layout="nested" allValues={['a', 'b']} defaultValue={['a']}>
      <Checkbox parent label="All" />
      <Checkbox value="a" label="A" />
      <Checkbox value="b" label="B" />
    </CheckboxGroup>,
  );
  expect(box('All')).toBePartiallyChecked();

  await fireEvent.press(box('All'));
  expect(box('All')).toBeChecked();
  expect(box('B')).toBeChecked();

  await fireEvent.press(box('All'));
  expect(box('A')).not.toBeChecked();
});

test('takes tiles, and disables them with itself', async () => {
  const onValueChange = jest.fn();
  const group = (disabled: boolean) => (
    <CheckboxGroup layout="tiles" disabled={disabled} onValueChange={onValueChange}>
      <CheckboxTile value="gift" label="Gift wrap" meta="€3" />
    </CheckboxGroup>
  );
  const { rerender } = await render(group(false));

  await fireEvent.press(screen.getByText('€3'));
  expect(onValueChange).toHaveBeenCalledWith(['gift']);
  expect(box('Gift wrap').props.accessibilityHint).toBe('€3');

  await rerender(group(true));
  expect(box('Gift wrap')).toBeDisabled();
});

test('announces its error', async () => {
  await render(
    <CheckboxGroup error="Pick at least one">
      <Checkbox value="a" label="A" />
    </CheckboxGroup>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent('Pick at least one');
});

test('leaves disabled boxes as they are when the parent is pressed', async () => {
  const onValueChange = jest.fn();
  await render(
    <CheckboxGroup
      layout="nested"
      allValues={['a', 'b', 'c']}
      defaultValue={['b']}
      onValueChange={onValueChange}
    >
      <Checkbox parent label="All" />
      <Checkbox value="a" label="A" />
      <Checkbox value="b" label="B" disabled />
      <Checkbox value="c" label="C" disabled />
    </CheckboxGroup>,
  );

  await fireEvent.press(box('All'));
  expect(onValueChange).toHaveBeenLastCalledWith(['b', 'a']);
  await fireEvent.press(box('All'));
  expect(onValueChange).toHaveBeenLastCalledWith(['b']);
});
