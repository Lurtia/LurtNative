import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { matchesAccept } from '../../../lib/files';
import { ChatComposer } from './chat-composer';

const input = () => screen.getByPlaceholderText('Message');
const type = (value: string) => fireEvent.changeText(input(), value);
const send = () => fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
const isDisabled = () =>
  screen.getByRole('button', { name: 'Send message' }).props.accessibilityState.disabled;

const report = { name: 'report.pdf', uri: 'file:///report.pdf', mimeType: 'application/pdf' };
const photo = { name: 'Photo.JPG', uri: 'file:///photo.jpg', mimeType: 'image/jpeg' };

test('lets through the files that accept names', () => {
  expect(matchesAccept(report, undefined)).toBe(true);
  expect(matchesAccept(report, '.pdf,image/*')).toBe(true);
  expect(matchesAccept(photo, 'image/*')).toBe(true);
  expect(matchesAccept(photo, '.jpg')).toBe(true);
  expect(matchesAccept(report, 'image/*,text/plain')).toBe(false);
});

test('sends what was typed and empties', async () => {
  const onSend = jest.fn();
  const onValueChange = jest.fn();
  await render(<ChatComposer onSend={onSend} onValueChange={onValueChange} />);
  expect(isDisabled()).toBe(true);

  await type('Hello');
  expect(isDisabled()).toBe(false);
  await send();

  expect(onSend).toHaveBeenCalledWith({ text: 'Hello', attachments: [] });
  expect(onValueChange).toHaveBeenLastCalledWith('');
  expect(input().props.value).toBe('');
});

test('does not send spaces', async () => {
  const onSend = jest.fn();
  await render(<ChatComposer onSend={onSend} />);

  await type('   ');
  await send();

  expect(onSend).not.toHaveBeenCalled();
});

test('leaves the return key to new lines unless it is to send', async () => {
  const onSend = jest.fn();
  const view = await render(<ChatComposer onSend={onSend} defaultValue="Hi" />);
  expect(input().props.submitBehavior).toBe('newline');

  await view.rerender(<ChatComposer onSend={onSend} defaultValue="Hi" sendOnEnter />);
  expect(input().props.submitBehavior).toBe('submit');
  await fireEvent(input(), 'submitEditing', { nativeEvent: { text: 'Hi' } });

  expect(onSend).toHaveBeenCalledWith({ text: 'Hi', attachments: [] });
});

test('holds the message while a promise is on its way', async () => {
  let resolve = () => {};
  const onSend = jest.fn(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  await render(<ChatComposer onSend={onSend} />);
  await type('Hello');
  await send();

  expect(input().props.value).toBe('Hello');
  expect(input().props['aria-busy']).toBe(true);
  await type('Hello!');
  expect(input().props.value).toBe('Hello');
  await send();
  expect(onSend).toHaveBeenCalledTimes(1);

  await act(async () => resolve());
  expect(input().props.value).toBe('');
});

test('keeps the message when sending fails', async () => {
  await render(<ChatComposer onSend={() => Promise.reject(new Error('offline'))} />);
  await type('Hello');
  await act(async () => {
    await send();
  });

  expect(input().props.value).toBe('Hello');
  expect(isDisabled()).toBe(false);
});

test('attaches what the picker answers with, and removes it', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const onPickFiles = jest.fn().mockResolvedValue([report, photo]);
  const onSend = jest.fn();
  await render(<ChatComposer onPickFiles={onPickFiles} accept=".pdf,image/*" onSend={onSend} />);

  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Attach file' }));
  });

  expect(onPickFiles).toHaveBeenCalledWith({ accept: '.pdf,image/*', multiple: true });
  expect(screen.getByText('report.pdf')).toBeOnTheScreen();
  expect(announce).toHaveBeenLastCalledWith('report.pdf, Photo.JPG attached');

  await fireEvent.press(screen.getByRole('button', { name: 'Remove report.pdf' }));
  expect(screen.queryByText('report.pdf')).not.toBeOnTheScreen();
  expect(announce).toHaveBeenLastCalledWith('report.pdf removed');

  // Files can go without text.
  await send();
  expect(onSend).toHaveBeenCalledWith({
    text: '',
    attachments: [expect.objectContaining({ name: 'Photo.JPG', file: photo })],
  });
  expect(screen.queryByText('Photo.JPG')).not.toBeOnTheScreen();
});

test('takes one file with multiple off', async () => {
  const onAttachmentsChange = jest.fn();
  await render(
    <ChatComposer
      multiple={false}
      defaultAttachments={[{ id: 'old', name: 'old.txt' }]}
      onPickFiles={() => [report, photo]}
      onAttachmentsChange={onAttachmentsChange}
    />,
  );

  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Attach file' }));
  });

  expect(onAttachmentsChange).toHaveBeenLastCalledWith([
    expect.objectContaining({ name: 'report.pdf' }),
  ]);
});

test('has no attach button without a picker', async () => {
  await render(<ChatComposer />);
  expect(screen.queryByRole('button', { name: 'Attach file' })).not.toBeOnTheScreen();
});

test('cannot be typed into when disabled', async () => {
  await render(<ChatComposer disabled defaultValue="Hi" />);
  expect(input().props.editable).toBe(false);
  expect(isDisabled()).toBe(true);
});

test('says its name once while iOS reads the placeholder with it', async () => {
  await render(<ChatComposer />);
  expect(input().props['aria-label']).toBeUndefined();

  await type('Hello');
  expect(input().props['aria-label']).toBe('Message');
});

test('empties a draft that was sent after the composer had gone', async () => {
  let resolve = () => {};
  const onSend = () => new Promise<void>((done) => (resolve = done));
  const onValueChange = jest.fn();
  const view = await render(
    <ChatComposer value="Hello" onValueChange={onValueChange} onSend={onSend} />,
  );
  await send();
  await view.unmount();
  await act(async () => resolve());

  expect(onValueChange).toHaveBeenLastCalledWith('');
});

test('opens one picker at a time, and survives one that fails', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  let fail: (error: Error) => void = () => {};
  const onPickFiles = jest.fn(() => new Promise<never>((_, reject) => (fail = reject)));
  await render(<ChatComposer onPickFiles={onPickFiles} />);
  const attach = () => fireEvent.press(screen.getByRole('button', { name: 'Attach file' }));

  await attach();
  await attach();
  expect(onPickFiles).toHaveBeenCalledTimes(1);
  await act(async () => fail(new Error('denied')));
  expect(warn).toHaveBeenCalled();

  await attach();
  expect(onPickFiles).toHaveBeenCalledTimes(2);
  warn.mockRestore();
});
