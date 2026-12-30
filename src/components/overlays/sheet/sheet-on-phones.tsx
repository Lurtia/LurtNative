import { createContext, useContext, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

/** A narrower window is a phone, as below `sm` in the web library. */
const phoneWidth = 640;

export const SheetOnPhonesContext = createContext(false);

export interface SheetOnPhonesProviderProps {
  /** Turns the sheets on or off for what is inside. @default true */
  enabled?: boolean;
  children?: ReactNode;
}

/**
 * Every select inside it comes up as a sheet from the bottom of the screen on a
 * phone, where the window is narrower than 640px, instead of opening under its
 * field. On a wider screen nothing changes. `sheetOnPhones` on one of them says
 * otherwise for that one.
 */
export function SheetOnPhonesProvider({ enabled = true, children }: SheetOnPhonesProviderProps) {
  return <SheetOnPhonesContext value={enabled}>{children}</SheetOnPhonesContext>;
}

/**
 * Whether a popup is a sheet here: asked for, by its own prop before the
 * provider, and on a phone.
 */
export function useSheetOnPhones(own: boolean | undefined) {
  const inherited = useContext(SheetOnPhonesContext);
  const { width } = useWindowDimensions();
  return (own ?? inherited) && width < phoneWidth;
}
