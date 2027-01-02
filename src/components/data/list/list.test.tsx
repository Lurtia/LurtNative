import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { keepsOwnLook } from '../../../lib/icon';
import { List, ListItem, ListSection } from './list';

test('names a section and presses a row', async () => {
  const onPress = jest.fn();
  await render(
    <List>
      <ListSection title="Network" footer="Note">
        <ListItem key="wifi" title="Wi-Fi" value="Home" onPress={onPress} />
      </ListSection>
    </List>,
  );

  expect(screen.getByRole('header', { name: 'Network' })).toBeOnTheScreen();
  expect(screen.getByText('Note')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Wi-Fi/ }));
  expect(onPress).toHaveBeenCalled();
});

test('marks the chosen row and keeps a disabled one still', async () => {
  const onPress = jest.fn();
  await render(
    <ListSection>
      <ListItem key="a" title="Light" selected onPress={() => {}} />
      <ListItem key="b" title="Dark" selected={false} disabled onPress={onPress} />
    </ListSection>,
  );

  expect(screen.getByRole('button', { name: 'Light' })).toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: 'Dark' }));

  expect(onPress).not.toHaveBeenCalled();
});

test('is not a button without a press', async () => {
  await render(<ListItem title="Version" value="1.0" />);

  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
  expect(screen.getByText('1.0')).toBeOnTheScreen();
});

test('takes away a removed row', async () => {
  const section = (keys: string[]) => (
    <ListSection>
      {keys.map((key) => (
        <ListItem key={key} title={key} />
      ))}
    </ListSection>
  );
  const view = await render(section(['one', 'two']));

  await view.rerender(section(['two']));
  await act(async () => {});

  expect(screen.queryByText('one')).not.toBeOnTheScreen();
  expect(screen.getByText('two')).toBeOnTheScreen();
});

test('leaves alone the colour of a leading component that keeps its own look', async () => {
  const seen: unknown[] = [];
  function Label({ color }: { color?: string }) {
    seen.push(color);
    return null;
  }
  await render(<ListItem title="Bug" leading={<Label />} />);
  expect(seen.at(-1)).toBeDefined();
  keepsOwnLook(Label);
  await render(<ListItem title="Bug" leading={<Label />} />);
  expect(seen.at(-1)).toBeUndefined();
});
