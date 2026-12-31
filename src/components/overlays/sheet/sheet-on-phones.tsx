import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

import { durations } from '../../../theme/tokens';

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
 * provider, and on a phone. Decided as the popup opens: a window that turns or is
 * resized under an open one does not swap it for the other, which would lose what
 * is typed in it.
 */
export function useSheetOnPhones(own: boolean | undefined, open = false) {
  const inherited = useContext(SheetOnPhonesContext);
  const { width } = useWindowDimensions();
  const narrow = width < phoneWidth;
  const [state, setState] = useState({ open, held: open ? narrow : null });
  if (state.open !== open) {
    // Latched as it opens, and kept after it closes, for the way out.
    setState({ open, held: open ? narrow : state.held });
  }
  // Once it is gone it follows the window again, as what has a closed look must.
  const leaving = !open && state.held !== null;
  useEffect(() => {
    if (!leaving) return;
    const gone = setTimeout(() => setState({ open: false, held: null }), durations.slow);
    return () => clearTimeout(gone);
  }, [leaving]);
  const phone = state.held === null || (open && !state.open) ? narrow : state.held;
  return (own ?? inherited) && phone;
}
