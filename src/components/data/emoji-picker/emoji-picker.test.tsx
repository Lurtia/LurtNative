import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { EmojiPicker } from './emoji-picker';
import { defaultEmojis } from './emojis';
import { isEmoji, search } from './search';

const type = (value: string) => fireEvent.changeText(screen.getByLabelText('Search emoji'), value);

test('knows one emoji from text', () => {
  for (const one of ['👍', '👍🏽', '❤️', '🇵🇱', '1️⃣', '👩‍💻', '🏴󠁧󠁢󠁳󠁣󠁴󠁿']) expect(isEmoji(one)).toBe(true);
  for (const other of ['a', '1', 'ok', '👍👍', '']) expect(isEmoji(other)).toBe(false);
});

test('finds by the start of the words of a name or keyword', () => {
  expect(search(defaultEmojis, 'thu up')[0]!.emoji).toBe('👍');
  expect(search(defaultEmojis, 'lol')[0]!.emoji).toBe('😂');
  expect(search(defaultEmojis, 'zzzz')).toEqual([]);
  expect(search(defaultEmojis, '🦩')).toEqual([{ emoji: '🦩', name: '🦩' }]);
});

test('picks an emoji by its button', async () => {
  const onSelect = jest.fn();
  await render(<EmojiPicker onSelect={onSelect} />);

  await fireEvent.press(screen.getByRole('button', { name: 'party popper' }));

  expect(onSelect).toHaveBeenCalledWith('🎉');
});

test('searches, says how many it found and empties again', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<EmojiPicker />);

  await type('rocket');
  expect(screen.getByRole('button', { name: 'rocket' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'party popper' })).not.toBeOnTheScreen();
  expect(announce).toHaveBeenLastCalledWith('1 emoji found');

  await type('qqq');
  expect(screen.getByText('No emoji found')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
  expect(screen.getByRole('button', { name: 'party popper' })).toBeOnTheScreen();
});

test('takes the first found on submit', async () => {
  const onSelect = jest.fn();
  await render(<EmojiPicker onSelect={onSelect} />);

  await type('fire');
  await act(() => fireEvent(screen.getByLabelText('Search emoji'), 'submitEditing'));

  expect(onSelect).toHaveBeenCalledWith('🔥');
});

test('takes a set and words of its own', async () => {
  await render(
    <EmojiPicker emojis={[{ emoji: '👍', name: 'tak' }]} labels={{ search: 'Szukaj emoji' }} />,
  );
  expect(screen.getByLabelText('Szukaj emoji')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'tak' })).toBeOnTheScreen();
});
