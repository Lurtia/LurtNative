import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef, useState, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

import { Text } from '../../typography/text';
import { changeOf, rewrite } from './change';
import { MarkdownEditor } from './markdown-editor';

const input = () => screen.getByLabelText('Description');
const type = (value: string) => fireEvent.changeText(input(), value);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const value = () => input().props.value as string;

async function select(start: number, end = start) {
  await fireEvent(input(), 'selectionChange', { nativeEvent: { selection: { start, end } } });
  await act(() => new Promise((resolve) => setTimeout(resolve, 1)));
}

test('reads back what was typed into the input', () => {
  const caret = { start: 2, end: 2 };
  expect(changeOf('a\nb', 'a\n\nb', caret)).toEqual({ start: 2, end: 2, insert: '\n' });
  expect(changeOf('abc', 'abX', { start: 3, end: 3 })).toEqual({ start: 2, end: 3, insert: 'X' });
  expect(rewrite('- one', { start: 5, end: 5, insert: '\n' })?.insert).toBe('\n- ');
  expect(rewrite('one', { start: 3, end: 3, insert: 's' })).toBeNull();
});

test('takes typing and wraps the selection from the toolbar', async () => {
  const onValueChange = jest.fn();
  await render(<MarkdownEditor label="Description" onValueChange={onValueChange} />);

  await type('hello world');
  await select(6, 11);
  await press('Bold');

  expect(value()).toBe('hello **world**');
  expect(onValueChange).toHaveBeenLastCalledWith('hello **world**');
});

test('continues a list on return and ends it on an empty item', async () => {
  await render(<MarkdownEditor label="Description" defaultValue="- [x] one" />);

  await type('- [x] one\n');
  expect(value()).toBe('- [x] one\n- [ ] ');
  await type('- [x] one\n- [ ] \n');
  expect(value()).toBe('- [x] one\n\n');
});

test('links a selection that an address is pasted over', async () => {
  await render(<MarkdownEditor label="Description" defaultValue="see docs" />);
  await select(4, 8);

  await type('see https://lurt.dev');

  expect(value()).toBe('see [docs](https://lurt.dev)');
});

test('opens the commands on a slash and runs the picked one', async () => {
  const onSelect = jest.fn();
  await render(
    <MarkdownEditor label="Description" commands={[{ id: 'sign', label: 'Sign off', onSelect }]} />,
  );

  await type('/quo');
  await press('Quote, >');
  expect(value()).toBe('> ');

  await type('> /sign');
  await press('Sign off');
  expect(onSelect).toHaveBeenCalled();
  expect(value()).toBe('> ');
  expect(screen.queryByText('Commands')).not.toBeOnTheScreen();
});

test('offers mentions after @ and tells what is searched', async () => {
  const onMentionQueryChange = jest.fn();
  await render(
    <MarkdownEditor
      label="Description"
      mentions={[
        { id: 'ada', label: 'Ada Lovelace' },
        { id: 'grace', label: 'Grace Hopper' },
      ]}
      onMentionQueryChange={onMentionQueryChange}
    />,
  );

  await type('ask @ad');
  expect(onMentionQueryChange).toHaveBeenLastCalledWith('ad');
  expect(screen.queryByRole('button', { name: 'Grace Hopper' })).not.toBeOnTheScreen();
  await press('Ada Lovelace');

  expect(value()).toBe('ask [@Ada Lovelace](mention:ada) ');
  expect(onMentionQueryChange).toHaveBeenLastCalledWith(null);
});

test('opens a list of your own, and closes it', async () => {
  await render(
    <MarkdownEditor
      label="Description"
      triggers={[
        {
          character: '#',
          label: 'Issues',
          items: async (query) =>
            query === 'log' ? [{ id: '7', label: 'Login fails', insert: '[#7](/7)' }] : [],
        },
      ]}
    />,
  );

  await act(async () => {
    await type('#log');
  });
  await press('Login fails');
  expect(value()).toBe('[#7](/7) ');

  await act(async () => {
    await type('[#7](/7) #log');
  });
  await press('Close suggestions');
  expect(screen.queryByRole('button', { name: 'Login fails' })).not.toBeOnTheScreen();
});

test('attaches a picked file and puts it into the text', async () => {
  const file = { name: 'shot.png', uri: 'file:///shot.png', mimeType: 'image/png' };
  const onPickFiles = jest.fn(() => [file]);
  await render(
    <MarkdownEditor
      label="Description"
      defaultValue="Look"
      onPickFiles={onPickFiles}
      onUpload={async () => ({ url: 'https://cdn.dev/shot.png' })}
    />,
  );

  await act(async () => {
    await press('Attach file');
  });

  expect(value()).toBe('Look\n\n![shot.png](https://cdn.dev/shot.png)\n');
});

test('leaves the caret alone when typing goes on before it is set', async () => {
  const ref = createRef<ComponentRef<typeof TextInput>>();
  await render(<MarkdownEditor ref={ref} label="Description" defaultValue="- one" />);
  const setSelection = jest.fn();
  Object.assign(ref.current!, { setSelection });

  await type('- one\n');
  expect(setSelection).toHaveBeenCalledWith(8, 8);
  setSelection.mockClear();

  // Two keys in one render: the list goes on, and the next key is typed already.
  const { onChangeText } = input().props;
  await act(() => {
    onChangeText('- one\n- \n');
    onChangeText('- one\n- \nx');
  });
  expect(setSelection).not.toHaveBeenCalled();
});

test('sends nothing again while read only', async () => {
  const props = {
    label: 'Description',
    onPickFiles: () => [{ name: 'a.pdf', uri: 'file:///a.pdf' }],
    onUpload: () => Promise.reject(new Error('offline')),
  };
  const view = await render(<MarkdownEditor {...props} />);
  await act(async () => {
    await press('Attach file');
  });

  await view.rerender(<MarkdownEditor {...props} readOnly />);
  await press('Retry a.pdf');
  expect(screen.getByLabelText('a.pdf, Upload failed. Try again.')).toBeOnTheScreen();
});

test('previews the text and keeps it', async () => {
  const onModeChange = jest.fn();
  await render(
    <MarkdownEditor
      label="Description"
      onModeChange={onModeChange}
      renderPreview={(text) => <Text>Preview of {text}</Text>}
    />,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Preview' }));
  expect(screen.getByText('Nothing to preview')).toBeOnTheScreen();
  expect(onModeChange).toHaveBeenCalledWith('preview');

  await fireEvent.press(screen.getByRole('button', { name: 'Write' }));
  await type('hi');
  await fireEvent.press(screen.getByRole('button', { name: 'Preview' }));
  expect(screen.getByText('Preview of hi')).toBeOnTheScreen();
});

test('takes a value from outside and nothing while read only', async () => {
  const view = await render(<MarkdownEditor label="Description" value="one" readOnly />);
  expect(input().props.editable).toBe(false);
  await press('Bold');
  expect(value()).toBe('one');

  await view.rerender(<MarkdownEditor label="Description" value="two" readOnly />);
  expect(value()).toBe('two');
});

test('goes back to the text of a parent that refused an edit', async () => {
  const onValueChange = jest.fn();
  function Short() {
    const [text, setText] = useState('12345');
    return (
      <MarkdownEditor
        label="Description"
        value={text}
        onValueChange={(next) => {
          onValueChange(next);
          if (next.length <= 9) setText(next);
        }}
      />
    );
  }
  await render(<Short />);

  await type('12345 and too long');
  expect(value()).toBe('12345');
  await press('Bold');

  expect(onValueChange.mock.lastCall![0]).not.toContain('too long');
});
