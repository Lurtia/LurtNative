import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { FileRow } from './file-row';
import { FileUpload } from './file-upload';
import type { PickedFile } from '../../../lib/files';
import { formatFileSize, sortFiles } from './files';

const pdf: PickedFile = { uri: 'file://a', name: 'a.pdf', size: 2048, mimeType: 'application/pdf' };
const video: PickedFile = { uri: 'file://b', name: 'b.mp4', size: 9e6, mimeType: 'video/mp4' };

test('sorts files by type, size and count', () => {
  const limits = { accept: '.pdf', maxSize: 4096, multiple: true, maxFiles: 1 };

  expect(sortFiles([pdf, video, { ...pdf, size: 9000 }, pdf], 0, limits).rejected).toEqual([
    { file: video, reason: 'type' },
    { file: { ...pdf, size: 9000 }, reason: 'size' },
    { file: pdf, reason: 'count' },
  ]);
  expect(formatFileSize(2048)).toBe('2 KB');
  expect(formatFileSize(19 * 1024 * 1024)).toBe('19 MB');
});

test('lists what is picked and takes it away again', async () => {
  const onFilesAdded = jest.fn();
  const onFileRemove = jest.fn();
  await render(
    <FileUpload
      multiple
      accept=".pdf"
      picker={{ files: async () => [pdf] }}
      onFilesAdded={onFilesAdded}
      onFileRemove={onFileRemove}
    />,
  );

  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Browse files' })));
  expect(screen.getByText('a.pdf')).toBeOnTheScreen();
  expect(screen.getByText('2 KB')).toBeOnTheScreen();
  expect(onFilesAdded).toHaveBeenCalledWith([pdf]);

  await fireEvent.press(screen.getByRole('button', { name: 'Remove a.pdf' }));
  expect(onFileRemove).toHaveBeenCalledWith(pdf);
  expect(screen.queryByText('a.pdf')).toBeNull();
});

test('says why a file was not taken', async () => {
  const onFilesRejected = jest.fn();
  await render(
    <FileUpload
      maxSize={1024}
      picker={{ files: async () => [pdf] }}
      onFilesRejected={onFilesRejected}
    />,
  );

  await act(async () => fireEvent.press(screen.getByRole('button', { name: 'Browse file' })));

  expect(screen.getByText('This file is too large')).toBeOnTheScreen();
  expect(onFilesRejected).toHaveBeenCalledWith([{ file: pdf, reason: 'size' }]);
});

test('shows how an upload is going, with cancel and retry', async () => {
  const onFileRetry = jest.fn();
  const view = await render(
    <FileUpload value={[pdf]} getFileState={() => ({ status: 'uploading', progress: 50 })} />,
  );

  expect(screen.getByRole('progressbar', { name: 'a.pdf' })).toHaveAccessibilityValue({
    min: 0,
    max: 100,
    now: 50,
  });
  expect(screen.getByText('50% · 1 KB of 2 KB')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Cancel upload of a.pdf' })).toBeOnTheScreen();

  await view.rerender(
    <FileUpload
      value={[pdf]}
      getFileState={() => ({ status: 'failed' })}
      onFileRetry={onFileRetry}
    />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Retry a.pdf' }));
  expect(onFileRetry).toHaveBeenCalledWith(pdf);
});

test('asks where the file comes from when there is more than one place', async () => {
  const camera = jest.fn(async () => []);
  const library = jest.fn(async () => []);
  await render(<FileUpload picker={{ camera, library }} />);

  await fireEvent.press(screen.getByRole('button', { name: 'Browse file' }));

  expect(await screen.findByRole('button', { name: 'Take photo' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Photo library' })).toBeOnTheScreen();
});

test('writes sizes and progress the way it is told to', async () => {
  const formatSize = (bytes: number) => `${bytes} B`;
  const view = await render(
    <FileRow name="a.pdf" size={200} progress={50} formatSize={formatSize} />,
  );
  expect(screen.getByText('50% · 100 B of 200 B')).toBeOnTheScreen();

  await view.rerender(
    <FileRow name="a.pdf" size={200} progress={50} formatProgress={(done) => `${done} z 100`} />,
  );
  expect(screen.getByText('50 z 100')).toBeOnTheScreen();
});

test('brings in a button that a row gets later, as the others come in', async () => {
  const { rerender } = await render(<FileRow name="a.pdf" />);
  await rerender(<FileRow name="a.pdf" status="done" onRemove={() => {}} />);
  let node = screen.getByRole('button', { name: 'Remove a.pdf' }).parent;
  while (node && !node.props.exiting) node = node.parent;
  expect(node?.props.entering).toBeDefined();
});
