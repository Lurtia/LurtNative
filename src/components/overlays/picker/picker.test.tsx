import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { Picker, type PickerProps } from './picker';

const options = [
  { value: 'bug', label: 'Bug' },
  { value: 'feature', label: 'Feature', keywords: ['idea'] },
];

function Example(props: Partial<PickerProps<boolean>>) {
  return (
    <Picker
      label="Labels"
      options={options}
      trigger={<Button>Label</Button>}
      {...(props as object)}
    />
  );
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const closed = () => act(async () => jest.runAllTimers());

const open = () => fireEvent.press(screen.getByRole('button', { name: 'Label' }));
const search = (text: string) => fireEvent.changeText(screen.getByPlaceholderText('Search…'), text);
const option = (name: string) => screen.queryByRole(/^(radio|checkbox|menuitem|button)$/, { name });

test('picks one and closes', async () => {
  const onValueChange = jest.fn();
  const onOpenChange = jest.fn();
  await render(<Example onValueChange={onValueChange} onOpenChange={onOpenChange} />);
  await open();

  await fireEvent.press(screen.getByText('Bug'));
  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  // Not while the popup is still on its way out: iOS could not open a dialog then.
  expect(onValueChange).not.toHaveBeenCalled();
  await closed();

  expect(onValueChange).toHaveBeenCalledWith('bug');
});

test('picks several and stays open', async () => {
  const onValueChange = jest.fn();
  await render(<Example multiple onValueChange={onValueChange} />);
  await open();

  await fireEvent.press(screen.getByText('Bug'));
  await fireEvent.press(screen.getByText('Feature'));

  expect(onValueChange).toHaveBeenLastCalledWith(['bug', 'feature']);
});

test('searches labels and keywords, and says when nothing matches', async () => {
  await render(<Example />);
  await open();

  await search('IDEA');
  expect(screen.getByText('Feature')).toBeOnTheScreen();
  expect(screen.queryByText('Bug')).not.toBeOnTheScreen();

  await search('zzz');
  expect(screen.getByText('No results')).toBeOnTheScreen();
  expect(option('Feature')).not.toBeOnTheScreen();
});

test('offers to create what it did not find', async () => {
  const onCreate = jest.fn();
  await render(<Example onCreate={onCreate} />);
  await open();
  await search('Chore');

  await fireEvent.press(screen.getByText('Create “Chore”'));
  expect(onCreate).not.toHaveBeenCalled();
  await closed();

  expect(onCreate).toHaveBeenCalledWith('Chore');
});

test('leaves out the search field when asked to', async () => {
  await render(<Example searchable={false} />);
  await open();

  expect(screen.getByText('Bug')).toBeOnTheScreen();
  expect(screen.queryByPlaceholderText('Search…')).toBeNull();
});
