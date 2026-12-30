/** A file that was picked on the device. */
export interface PickedFile {
  /** Where it can be read and uploaded from. */
  uri: string;
  name: string;
  /** In bytes, where the system tells. */
  size?: number;
  mimeType?: string;
}

/** Why a file was not taken: its type, its size, or there was no room for it. */
export type FileRejectionReason = 'type' | 'size' | 'count';

/** A file that was turned down. */
export interface FileRejection {
  file: PickedFile;
  /** The first of type, size and count that it did not pass. */
  reason: FileRejectionReason;
}

export interface FileLimits {
  /** As on a web file input: extensions, MIME types and `image/*`, separated by commas. */
  accept?: string | undefined;
  /** In bytes. */
  maxSize?: number | undefined;
  /** How many files may be held at once, with `multiple`. */
  maxFiles?: number | undefined;
  /** Several files, or one that each choice replaces. */
  multiple: boolean;
}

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

/**
 * Splits `incoming` into what can join the `held` files and what cannot, and
 * why. A single file replaces the one held, so it has room.
 */
export function sortFiles(
  incoming: readonly PickedFile[],
  held: number,
  { accept, maxSize, maxFiles, multiple }: FileLimits,
) {
  const accepted: PickedFile[] = [];
  const rejected: FileRejection[] = [];
  const room = multiple ? (maxFiles ?? Infinity) - held : Math.min(maxFiles ?? 1, 1);
  for (const file of incoming) {
    const reason = !matchesAccept(file, accept)
      ? 'type'
      : maxSize !== undefined && (file.size ?? 0) > maxSize
        ? 'size'
        : accepted.length >= room
          ? 'count'
          : undefined;
    if (reason) rejected.push({ file, reason });
    else accepted.push(file);
  }
  return { accepted, rejected };
}

/** The English error shown for files that were not taken. */
export function defaultRejectionMessage(
  rejections: readonly FileRejection[],
  { maxFiles, multiple }: FileLimits,
) {
  const [first, ...rest] = rejections;
  if (!first) return '';
  if (rest.some(({ reason }) => reason !== first.reason)) return 'Some files could not be added';
  const several = rest.length > 0;
  if (first.reason === 'size') {
    return several ? 'These files are too large' : 'This file is too large';
  }
  if (first.reason === 'type') {
    return several ? 'These file types are not supported' : 'This file type is not supported';
  }
  if (!multiple || maxFiles === 1) return 'Choose only one file';
  return maxFiles === undefined ? 'Too many files' : `You can add up to ${maxFiles} files`;
}

const units = ['KB', 'MB', 'GB', 'TB'] as const;

/** A size in bytes as text, such as `2.4 MB`, in steps of 1024. */
export function formatFileSize(bytes: number) {
  let value = Number.isFinite(bytes) ? Math.max(bytes, 0) : 0;
  let step = 0;
  // 1023.6 KB is written as 1 MB, not as 1024 KB.
  while (Math.round(value) >= 1024 && step < units.length) {
    value /= 1024;
    step += 1;
  }
  if (step === 0) return `${Math.round(value)} B`;
  const shown = value < 9.95 ? Math.round(value * 10) / 10 : Math.round(value);
  return `${shown} ${units[step - 1]}`;
}
