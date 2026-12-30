/** A file that was picked on the device. */
export interface PickedFile {
  /** Where it can be read and uploaded from. */
  uri: string;
  name: string;
  /** In bytes, where the system tells. */
  size?: number;
  mimeType?: string;
}

/** What a component asks the app's picker for. */
export interface PickFilesRequest {
  /** Which files, as on the web's `<input type="file">`: `'.pdf,image/*'`. */
  accept?: string | undefined;
  multiple: boolean;
}

/** Opens a picker of the app's; an empty answer, or none, means that nothing was picked. */
export type PickFiles = (
  request: PickFilesRequest,
) => Promise<readonly PickedFile[] | null | undefined> | readonly PickedFile[] | null | undefined;

export const acceptList = (accept: string | undefined) =>
  (accept ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

/** Whether `file` is one that `accept` takes. */
export function matchesAccept(file: PickedFile, accept: string | undefined) {
  const wanted = acceptList(accept);
  if (!wanted.length) return true;
  const name = file.name.toLowerCase();
  const type = (file.mimeType ?? '').toLowerCase();
  return wanted.some((entry) => {
    if (entry.startsWith('.')) return name.endsWith(entry);
    if (entry.endsWith('/*')) return type.startsWith(entry.slice(0, -1));
    return type === entry;
  });
}
