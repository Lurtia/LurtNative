import { createContext, useContext, type ReactNode } from 'react';

/** Puts text on the clipboard, such as `Clipboard.setStringAsync` of `expo-clipboard`. */
export type WriteText = (text: string) => void | PromiseLike<unknown>;

export const ClipboardContext = createContext<WriteText | undefined>(undefined);

/**
 * Tells what copy buttons write with. React Native has no clipboard of its own,
 * and Lurt brings none: give it the one your app uses.
 */
export function ClipboardProvider({
  writeText,
  children,
}: {
  writeText: WriteText;
  children: ReactNode;
}) {
  return <ClipboardContext value={writeText}>{children}</ClipboardContext>;
}

/** The writer a component was given, or the one of the provider around it. */
export const useWriteText = (own?: WriteText) => {
  const provided = useContext(ClipboardContext);
  return own ?? provided;
};
