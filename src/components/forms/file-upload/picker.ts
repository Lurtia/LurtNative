import { createContext } from 'react';

import { acceptList, type PickedFile } from '../../../lib/files';

export type FileSource = 'camera' | 'library' | 'files';

export interface PickRequest {
  accept?: string | undefined;
  multiple: boolean;
  /** Which camera to start with. */
  capture?: 'user' | 'environment' | undefined;
  /** How many may still be taken. */
  limit?: number | undefined;
}

/**
 * How files are picked on the device, one function for each source there is.
 * Each resolves with what was picked, or `[]` when the person backed out.
 * `expoFilePicker()` of `@lurtia/lurt-native/expo-pickers` makes one.
 */
export type FilePicker = Partial<
  Record<FileSource, (request: PickRequest) => Promise<PickedFile[]>>
>;

export const FilePickerContext = createContext<FilePicker | null>(null);

/** The sources of a picker that can give a file that `accept` takes. */
export function sourcesFor(picker: FilePicker | null | undefined, accept: string | undefined) {
  const wanted = acceptList(accept);
  const pictures =
    wanted.length === 0 ||
    wanted.some((entry) => /^image\/|^\.(png|jpe?g|gif|webp|heic|heif)$/.test(entry));
  const all: FileSource[] = pictures ? ['camera', 'library', 'files'] : ['files'];
  return all.filter((source) => picker?.[source]);
}
