import { fireEvent, render, screen } from '@testing-library/react-native';

import { Toggle } from './toggle';
import { ToggleGroup } from './toggle-group';

const toggle = (name: string) => screen.getByRole('togglebutton', { name });
const on = (name: string) => toggle(name).props.accessibilityState.checked;

test('stays pressed until pressed again', async () => {
  const onPressedChange = jest.fn();
  await render(<Toggle onPressedChange={onPressedChange}>Bold</Toggle>);

  await fireEvent.press(screen.getByText('Bold'));
  expect(on('Bold')).toBe(true);
  await fireEvent.press(screen.getByText('Bold'));

  expect(onPressedChange.mock.calls).toEqual([[true], [false]]);
});

test('has one toggle of a group on, or several', async () => {
  const onValueChange = jest.fn();
  const group = (multiple: boolean) => (
    <ToggleGroup aria-label="Align" multiple={multiple} onValueChange={onValueChange}>
      <Toggle value="left">Left</Toggle>
      <Toggle value="right">Right</Toggle>
    </ToggleGroup>
  );
  const { rerender } = await render(group(false));

  await fireEvent.press(screen.getByText('Left'));
  await fireEvent.press(screen.getByText('Right'));
  expect(onValueChange).toHaveBeenLastCalledWith(['right']);
  expect(on('Left')).toBe(false);

  await rerender(group(true));
  await fireEvent.press(screen.getByText('Left'));
  expect(onValueChange).toHaveBeenLastCalledWith(['right', 'left']);
});

test('is disabled with its group', async () => {
  await render(
    <ToggleGroup disabled>
      <Toggle value="a">A</Toggle>
    </ToggleGroup>,
  );

  expect(toggle('A')).toBeDisabled();
});
