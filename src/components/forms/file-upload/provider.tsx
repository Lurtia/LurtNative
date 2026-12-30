import type { ReactNode } from 'react';

import { FilePickerContext, type FilePicker } from './picker';

/** Gives every `FileUpload` and `PictureField` under it the way to pick files. */
export function FilePickerProvider({
  picker,
  children,
}: {
  picker: FilePicker;
  children: ReactNode;
}) {
  return <FilePickerContext value={picker}>{children}</FilePickerContext>;
}
