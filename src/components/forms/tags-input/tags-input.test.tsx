import { fireEvent, render, screen } from '@testing-library/react-native';

import { placePopup } from '../../../test/popup';
import { TagsInput } from './tags-input';

const input = () => screen.getByLabelText('Tags');
const type = (text: string) => fireEvent.changeText(input(), text);
const removeButton = (tag: string) => screen.queryByRole('button', { name: `Remove ${tag}` });

test('adds on a comma and on return, and removes from a chip', async () => {
  const onValueChange = jest.fn();
  await render(<TagsInput label="Tags" onValueChange={onValueChange} />);

  await type('oak,');
  await type('ash');
  await fireEvent(input(), 'submitEditing');
  expect(onValueChange).toHaveBeenLastCalledWith(['oak', 'ash']);
  expect(input()).toHaveDisplayValue('');

  await fireEvent.press(removeButton('oak')!);
  expect(onValueChange).toHaveBeenLastCalledWith(['ash']);
});

test('adds everything that is pasted', async () => {
  const onValueChange = jest.fn();
  await render(<TagsInput aria-label="Tags" onValueChange={onValueChange} />);

  await type('oak, ash, elm');

  expect(onValueChange).toHaveBeenCalledWith(['oak', 'ash', 'elm']);
});

test('refuses a duplicate and what validate refuses', async () => {
  await render(
    <TagsInput
      aria-label="Tags"
      defaultValue={['oak']}
      validate={(tag) => (tag.length < 3 ? 'Too short' : undefined)}
    />,
  );

  await type('oak,');
  expect(screen.getByRole('alert')).toHaveTextContent('“oak” is already on the list.');
  expect(input()).toHaveDisplayValue('oak');

  await type('ab,');
  expect(screen.getByRole('alert')).toHaveTextContent('Too short');
});

test('removes the last tag with backspace in an empty input', async () => {
  const onValueChange = jest.fn();
  await render(
    <TagsInput aria-label="Tags" defaultValue={['oak', 'ash']} onValueChange={onValueChange} />,
  );

  await fireEvent(input(), 'keyPress', { nativeEvent: { key: 'Backspace' } });

  expect(onValueChange).toHaveBeenCalledWith(['oak']);
});

test('picks from the suggestions that match', async () => {
  const onValueChange = jest.fn();
  await render(
    <TagsInput aria-label="Tags" suggestions={['Oak', 'Ash']} onValueChange={onValueChange} />,
  );

  await fireEvent(input(), 'focus');
  await type('a');
  await placePopup();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Ash' }));

  expect(onValueChange).toHaveBeenCalledWith(['Ash']);
});

test('adds what is left when the field is left', async () => {
  const onValueChange = jest.fn();
  await render(<TagsInput aria-label="Tags" onValueChange={onValueChange} />);

  await type('oak');
  await fireEvent(input(), 'blur');

  expect(onValueChange).toHaveBeenCalledWith(['oak']);
});

test('splits by a separator of its own, whatever its flags', async () => {
  const onValueChange = jest.fn();
  await render(<TagsInput aria-label="Tags" separator={/x/gi} onValueChange={onValueChange} />);

  await type('oakX');
  await type('ashX');

  expect(onValueChange).toHaveBeenLastCalledWith(['oak', 'ash']);
});
