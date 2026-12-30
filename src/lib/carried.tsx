import { useCallback, useContext, type ReactNode } from 'react';

import { FilePickerContext } from '../components/forms/file-upload/picker';
import { ClipboardContext } from './clipboard';

/**
 * The library's own providers that an app may put around one part of it, carried
 * over to what is drawn elsewhere in the tree, such as the content of a sheet.
 */
export function useCarried() {
  const writeText = useContext(ClipboardContext);
  const picker = useContext(FilePickerContext);
  return useCallback(
    (node: ReactNode) => (
      <ClipboardContext value={writeText}>
        <FilePickerContext value={picker}>{node}</FilePickerContext>
      </ClipboardContext>
    ),
    [writeText, picker],
  );
}
