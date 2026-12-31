import { act, fireEvent, render, renderHook, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { RevealContext } from '../../../lib/reveal';
import { Avatar } from '../../data/avatar';
import { defaultEditorLabels as labels } from './labels';
import { SuggestionMenu } from './suggestion-menu';
import { EditorToolbar } from './toolbar';
import { UploadList, useUploads } from './use-uploads';

const file = { name: 'report.pdf', uri: 'file:///report.pdf', mimeType: 'application/pdf' };

test('shows which formats are on', async () => {
  const onPress = jest.fn();
  await render(
    <EditorToolbar
      label="Formatting"
      groups={[[{ key: 'bold', label: 'Bold', icon: null, pressed: true }]]}
      onPress={onPress}
    />,
  );

  const bold = screen.getByRole('button', { name: 'Bold', selected: true });
  await fireEvent.press(bold);

  expect(onPress).toHaveBeenCalledWith('bold');
});

test('offers its rows, says how many there are and closes', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const onPick = jest.fn();
  const onClose = jest.fn();
  await render(
    <SuggestionMenu
      open
      items={[{ key: 'ada', label: 'Ada', description: 'ada@acme.dev' }]}
      label="People"
      loading={false}
      loadingLabel="Searching…"
      closeLabel="Close suggestions"
      announcement="1 suggestion"
      onPick={onPick}
      onClose={onClose}
    />,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Ada, ada@acme.dev' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Close suggestions' }));

  expect(onPick).toHaveBeenCalledWith('ada');
  expect(onClose).toHaveBeenCalled();
  expect(announce).toHaveBeenLastCalledWith('1 suggestion');
});

test('leaves an avatar its own size and colour', async () => {
  await render(
    <SuggestionMenu
      open
      items={[{ key: 'ada', label: 'Ada', icon: <Avatar testID="face" size="sm" initials="AL" /> }]}
      label="People"
      loading={false}
      loadingLabel="Searching…"
      closeLabel="Close suggestions"
      announcement=""
      onPick={() => {}}
      onClose={() => {}}
    />,
  );
  const face = screen.getByTestId('face', { includeHiddenElements: true });
  expect(face.props.className).toContain('size-6');
  expect(face.props.className).toContain('bg-neutral-soft');
});

test('sends a file, reports how far it is and drops the row when it is done', async () => {
  jest.useFakeTimers();
  let finish: (result: { url: string }) => void = () => {};
  let report: (percent: number) => void = () => {};
  const onUploaded = jest.fn();
  const onUploadingChange = jest.fn();
  const { result } = await renderHook(() =>
    useUploads({
      accept: '.pdf',
      onUploaded,
      onUploadingChange,
      onUpload: (_, options) => {
        report = options.onProgress;
        return new Promise((resolve) => (finish = resolve));
      },
    }),
  );

  await act(() => result.current.add([file, { name: 'a.txt', uri: 'file:///a.txt' }]));
  expect(result.current.uploads).toHaveLength(1);
  expect(onUploadingChange).toHaveBeenLastCalledWith(true);
  await act(() => report(40));
  expect(result.current.uploads[0]!.progress).toBe(40);

  await act(async () => finish({ url: 'https://x.dev/r' }));
  expect(onUploaded).toHaveBeenCalledWith({ url: 'https://x.dev/r' }, file);
  expect(result.current.uploads[0]!.status).toBe('done');
  await act(() => jest.advanceTimersByTime(1000));
  expect(result.current.uploads).toEqual([]);
  jest.useRealTimers();
});

test('aborts what is removed, and sends again what failed', async () => {
  const signals: AbortSignal[] = [];
  const { result } = await renderHook(() =>
    useUploads({
      accept: undefined,
      onUploaded: () => {},
      onUploadingChange: undefined,
      onUpload: (_, { signal }) => {
        signals.push(signal);
        return signals.length === 1 ? Promise.reject(new Error('offline')) : new Promise(() => {});
      },
    }),
  );

  await act(async () => result.current.add([file]));
  expect(result.current.uploads[0]!.status).toBe('failed');
  await act(async () => result.current.retry(result.current.uploads[0]!));
  expect(result.current.uploads[0]!.status).toBe('uploading');
  await act(() => result.current.remove(result.current.uploads[0]!.id));
  expect(signals[1]!.aborted).toBe(true);
});

test('names each row and its buttons', async () => {
  const remove = jest.fn();
  const retry = jest.fn();
  await render(
    <UploadList
      uploads={[
        { id: '1', file, status: 'failed', progress: undefined },
        { id: '2', file: { name: 'b.zip', uri: 'file:///b' }, status: 'uploading', progress: 12 },
      ]}
      remove={remove}
      retry={retry}
      labels={labels}
      disabled={false}
    />,
  );

  expect(screen.getByLabelText('report.pdf, Upload failed. Try again.')).toBeOnTheScreen();
  expect(screen.getByLabelText('b.zip, 12%')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Retry report.pdf' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Remove b.zip' }));
  expect(retry).toHaveBeenCalled();
  expect(remove).toHaveBeenCalledWith('2');
});

test('says uploading is over when the editor goes while it is at it', async () => {
  const onUploadingChange = jest.fn();
  const view = await renderHook(() =>
    useUploads({
      accept: undefined,
      onUploaded: () => {},
      onUploadingChange,
      onUpload: () => new Promise(() => {}),
    }),
  );
  await act(() => view.result.current.add([file]));

  await view.unmount();

  expect(onUploadingChange.mock.calls).toEqual([[true], [false]]);
});

test('brings the whole list into sight each time it opens', async () => {
  const reveal = jest.fn();
  const menu = (open: boolean) => (
    <RevealContext value={reveal}>
      <SuggestionMenu
        open={open}
        items={[{ key: 'ada', label: 'Ada' }]}
        label="People"
        loading={false}
        loadingLabel="Searching…"
        closeLabel="Close suggestions"
        announcement=""
        onPick={() => {}}
        onClose={() => {}}
      />
    </RevealContext>
  );
  const lay = () =>
    fireEvent(screen.getByRole('header', { name: 'People' }), 'layout', {
      nativeEvent: { layout: { height: 100 } },
    });
  const view = await render(menu(true));
  await lay();
  await view.rerender(menu(false));
  await view.rerender(menu(true));
  await lay();

  expect(reveal.mock.calls.map(([, grown]) => grown)).toEqual([100, 100]);
});
