import { render, screen } from '@testing-library/react-native';
import { createRef, type ComponentRef } from 'react';
import { StyleSheet, type View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { choiceChipVariants, ChoiceChip } from '../data/tag';
import { buttonVariants, iconButtonVariants } from './button';
import { CheckboxTile } from './checkbox-group/checkbox-tile';
import { Combobox } from './combobox';
import { DatePicker } from './date-picker';
import { OtpInput } from './otp-input';
import { PictureField } from './picture-field';
import { Select } from './select';
import { Slider } from './slider';
import { TagsInput } from './tags-input';
import { TimeField, TimePicker } from './time-picker';
import { Toggle } from './toggle';

const margin = { marginTop: 7 };
const hidden = { includeHiddenElements: true };

/** Whether something drawn has the margin in its style. */
const styled = () =>
  screen.root!.queryAll(
    (node) => 'marginTop' in (StyleSheet.flatten(node.props.style as object) ?? {}),
  ).length > 0;

test.each([
  ['Select', <Select key="0" options={[{ value: 'a', label: 'A' }]} style={margin} />],
  ['Combobox', <Combobox key="1" options={[{ value: 'a', label: 'A' }]} style={margin} />],
  ['TagsInput', <TagsInput key="2" style={margin} />],
  ['OtpInput', <OtpInput key="3" style={margin} />],
  ['DatePicker', <DatePicker key="4" style={margin} />],
  ['TimeField', <TimeField key="5" style={margin} />],
  ['TimePicker', <TimePicker key="6" label="At" style={margin} />],
  ['Slider', <Slider key="7" style={margin} />],
  ['PictureField', <PictureField key="8" style={margin} />],
  [
    'Toggle',
    <Toggle key="9" style={margin}>
      Bold
    </Toggle>,
  ],
  [
    'ChoiceChip',
    <ChoiceChip key="10" style={margin}>
      Open
    </ChoiceChip>,
  ],
  ['CheckboxTile', <CheckboxTile key="11" value="a" label="A" style={margin} />],
])('%s takes a style', async (_, element) => {
  await render(element, { wrapper: GestureHandlerRootView });

  expect(styled()).toBe(true);
});

test('hands out the view of a field', async () => {
  const select = createRef<ComponentRef<typeof View>>();
  const date = createRef<ComponentRef<typeof View>>();
  const chip = createRef<ComponentRef<typeof View>>();
  await render(
    <>
      <Select ref={select} options={[{ value: 'a', label: 'A' }]} aria-label="Colour" />
      <DatePicker ref={date} aria-label="Day" />
      <ChoiceChip ref={chip}>Open</ChoiceChip>
    </>,
    { wrapper: GestureHandlerRootView },
  );

  expect(screen.getByRole('button', { name: 'Colour', ...hidden })).toBeOnTheScreen();
  expect(select.current).not.toBeNull();
  expect(date.current).not.toBeNull();
  expect(chip.current).not.toBeNull();
});

test('gives its looks to other elements', () => {
  expect(buttonVariants()).toContain('bg-accent');
  expect(buttonVariants({ variant: 'soft', size: 'lg' })).toContain('min-h-12');
  expect(iconButtonVariants({ size: 'md' })).toContain('size-10');
  expect(choiceChipVariants({ size: 'md' })).toContain('h-8');
});
