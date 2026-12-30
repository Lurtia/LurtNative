// What the stories of the editors use in place of a file picker and a server.
import type { EditorUpload } from '../components/forms/editor/types';
import type { PickedFile } from '../lib/files';

let picked = 0;

/** A picker that answers at once. */
export const pickFake = (): PickedFile[] => {
  picked += 1;
  return [{ name: `notes-${picked}.pdf`, uri: `file:///notes-${picked}.pdf` }];
};

/** An upload that takes a moment and says how far it is. */
export const uploadFake: EditorUpload = (file, { signal, onProgress }) =>
  new Promise((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent += 10;
      onProgress(percent);
      if (percent < 100) return;
      clearInterval(timer);
      resolve({ url: `https://example.com/${file.name}` });
    }, 200);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('aborted'));
    });
  });
