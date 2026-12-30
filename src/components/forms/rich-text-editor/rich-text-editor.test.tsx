import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { useLayoutEffect, useState } from 'react';
import { Image } from 'react-native';

import { enriched } from '../../../test/enriched';
import { RichTextEditor } from './rich-text-editor';

jest.mock('react-native-enriched-html', () => require('../../../test/enriched'));

const view = () => screen.getByTestId('rich-text');
const html = (body: string) => ({ nativeEvent: { value: `<html>\n${body}\n</html>` } });
const off = { isActive: false, isConflicting: false, isBlocking: false };
const states = (change: object) => ({
  nativeEvent: {
    h2: off,
    bold: off,
    italic: off,
    strikeThrough: off,
    link: off,
    inlineCode: off,
    codeBlock: off,
    blockQuote: off,
    unorderedList: off,
    orderedList: off,
    checkboxList: off,
    ...change,
  },
});

beforeEach(() => jest.clearAllMocks());

describe('RichTextEditor', () => {
  it('names the text and hands the view its document as HTML', async () => {
    await render(<RichTextEditor label="Notes" helper="Markdown" defaultValue="**Hi**" />);
    expect(view().props.accessibilityLabel).toBe('Notes');
    expect(view().props.accessibilityValue).toEqual({ text: 'Hi' });
    expect(view().props.accessibilityHint).toBe('Markdown');
    expect(view().props.defaultValue).toBe('<html>\n<p><b>Hi</b></p>\n</html>');
  });

  it('reads the text to a screen reader without its Markdown', async () => {
    const editor = await render(<RichTextEditor placeholder="Write" />);
    expect(view().props.accessibilityValue).toEqual({ text: 'Write' });
    await editor.rerender(
      <RichTextEditor placeholder="Write" value={'## A & B\n\n- **one**\n- two'} />,
    );
    expect(view().props.accessibilityValue).toEqual({ text: 'A & B\none\ntwo' });
  });

  it('reports what is typed as Markdown, and nothing for an unchanged document', async () => {
    const onValueChange = jest.fn();
    await render(<RichTextEditor defaultValue="Hi" onValueChange={onValueChange} />);
    await fireEvent(view(), 'changeHtml', html('<p>Hi</p>'));
    expect(onValueChange).not.toHaveBeenCalled();
    await fireEvent(view(), 'changeHtml', html('<h2>Hi</h2>'));
    expect(onValueChange).toHaveBeenCalledWith('## Hi');
    expect(enriched.setValue).not.toHaveBeenCalled();
  });

  it('puts a value set from outside into the view', async () => {
    const { rerender } = await render(<RichTextEditor value="One" />);
    await rerender(<RichTextEditor value="Two" />);
    expect(enriched.setValue).toHaveBeenCalledWith('<html>\n<p>Two</p>\n</html>');
  });

  it('keeps a value the parent refused to change', async () => {
    await render(<RichTextEditor value="One" />);
    await fireEvent(view(), 'changeHtml', html('<p>One more</p>'));
    expect(enriched.setValue).toHaveBeenCalledWith('<html>\n<p>One</p>\n</html>');
  });

  it('does not take its own earlier value for one set from outside', async () => {
    // The next key arrives once the parent has drawn the last one, and before
    // the editor has had a look at what it drew.
    function Typist() {
      const [value, setValue] = useState('a');
      useLayoutEffect(() => {
        if (value === 'ab') view().props.onChangeHtml(html('<p>abc</p>'));
      }, [value]);
      return <RichTextEditor value={value} onValueChange={setValue} />;
    }
    await render(<Typist />);
    await fireEvent(view(), 'changeHtml', html('<p>ab</p>'));
    expect(enriched.setValue).not.toHaveBeenCalled();
  });

  it('formats from the toolbar and shows what is on', async () => {
    await render(<RichTextEditor />);
    await fireEvent.press(screen.getByRole('button', { name: 'Bold' }));
    expect(enriched.toggleBold).toHaveBeenCalled();
    await fireEvent(view(), 'focus');
    await fireEvent(
      view(),
      'changeState',
      states({ bold: { ...off, isActive: true }, italic: { ...off, isBlocking: true } }),
    );
    expect(screen.getByRole('button', { name: 'Bold' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Italic' })).toBeDisabled();
  });

  it('asks for the address of a link and puts it over the selection', async () => {
    await render(<RichTextEditor />);
    await fireEvent(view(), 'changeSelection', {
      nativeEvent: { start: 0, end: 4, text: 'here' },
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Link' }));
    await fireEvent.changeText(screen.getByLabelText('Link address'), 'not an address');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.getByText('Enter a web or mail address')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Link address'), 'example.com');
    await fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(enriched.setLink).toHaveBeenCalledWith(0, 4, 'here', 'https://example.com');
    expect(screen.queryByLabelText('Link address')).toBeNull();
    // Back to the text.
    expect(enriched.focus).toHaveBeenCalled();
  });

  it('offers people after an @ and puts the picked one in', async () => {
    const onMentionQueryChange = jest.fn();
    await render(
      <RichTextEditor
        mentions={[
          { id: 'ada', label: 'Ada Lovelace' },
          { id: 'alan', label: 'Alan Turing' },
        ]}
        onMentionQueryChange={onMentionQueryChange}
      />,
    );
    expect(view().props.mentionIndicators).toEqual(['@']);
    await act(() => view().props.onStartMention('@'));
    await act(() => view().props.onChangeMention({ indicator: '@', text: 'ada' }));
    expect(onMentionQueryChange).toHaveBeenLastCalledWith('ada');
    expect(screen.queryByText('Alan Turing')).toBeNull();
    await fireEvent.press(screen.getByText('Ada Lovelace'));
    expect(enriched.setMention).toHaveBeenCalledWith('@', '@Ada Lovelace', { id: 'ada' });
  });

  it('cannot be changed while read only or disabled', async () => {
    await render(<RichTextEditor readOnly />);
    expect(view().props.editable).toBe(false);
    expect(screen.getByRole('button', { name: 'Bold' })).toBeDisabled();
  });

  const attachment = { name: 'a.pdf', uri: 'file:///a.pdf' };
  const upload = () => jest.fn().mockResolvedValue({ url: 'https://x.dev/a.pdf' });
  const attach = () => fireEvent.press(screen.getByRole('button', { name: 'Attach file' }));

  it('adds a file under a text that nobody has been in', async () => {
    const onValueChange = jest.fn();
    await render(
      <RichTextEditor
        defaultValue="Hello"
        onUpload={upload()}
        onPickFiles={jest.fn().mockResolvedValue([attachment])}
        onValueChange={onValueChange}
      />,
    );
    await attach();
    expect(onValueChange).toHaveBeenLastCalledWith('Hello\n\n[a.pdf](https://x.dev/a.pdf)');
    expect(enriched.setValue).toHaveBeenLastCalledWith(
      '<html>\n<p>Hello</p>\n<p><a href="https://x.dev/a.pdf">a.pdf</a></p>\n</html>',
    );
    expect(enriched.setLink).not.toHaveBeenCalled();
  });

  it('attaches a file after what is selected, not over it', async () => {
    await render(
      <RichTextEditor
        defaultValue="Hello"
        onUpload={upload()}
        onPickFiles={jest.fn().mockResolvedValue([attachment])}
      />,
    );
    await fireEvent(view(), 'focus');
    await fireEvent(view(), 'changeSelection', {
      nativeEvent: { start: 0, end: 4, text: 'Hell' },
    });
    await attach();
    expect(enriched.setLink).toHaveBeenCalledWith(4, 4, 'a.pdf', 'https://x.dev/a.pdf');
  });

  it('opens one picker at a time, and survives one that fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    let fail: (error: Error) => void = () => {};
    const onPickFiles = jest.fn(() => new Promise<never>((_, reject) => (fail = reject)));
    await render(<RichTextEditor onUpload={upload()} onPickFiles={onPickFiles} />);
    await attach();
    await attach();
    expect(onPickFiles).toHaveBeenCalledTimes(1);
    await act(async () => fail(new Error('denied')));
    expect(warn).toHaveBeenCalled();
    await attach();
    expect(onPickFiles).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
});

describe('RichTextEditor images', () => {
  it('shows an image of the value at its own size', async () => {
    const size = Promise.resolve({ width: 560, height: 280 });
    (jest.spyOn(Image, 'getSize') as unknown as jest.Mock).mockReturnValue(size);
    await render(<RichTextEditor defaultValue="![A cat](https://x.dev/cat.png)" />);
    await waitFor(() =>
      expect(enriched.setValue).toHaveBeenCalledWith(
        '<html>\n<p><img src="https://x.dev/cat.png" width="280" height="140"/></p>\n</html>',
      ),
    );
  });
});
