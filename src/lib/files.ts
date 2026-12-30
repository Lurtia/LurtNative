/** A file the app picked, such as with a document or image picker. */
export interface PickedFile {
  name: string;
  /** Where its contents are, such as a `file://` URI. */
  uri: string;
  /** Its MIME type. */
  type?: string | undefined;
  /** In bytes. */
  size?: number | undefined;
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

/** Whether the file is one that `accept` lets through. */
export function matchesAccept(file: PickedFile, accept: string | undefined): boolean {
  const wanted = (accept ?? '')
    .split(',')
    .map((each) => each.trim().toLowerCase())
    .filter(Boolean);
  if (wanted.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type ?? '').toLowerCase();
  return wanted.some((each) => {
    if (each.startsWith('.')) return name.endsWith(each);
    if (each.endsWith('/*')) return type.startsWith(each.slice(0, -1));
    return type === each;
  });
}
