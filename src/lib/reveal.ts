import { createContext, type ComponentRef } from 'react';
import type { View } from 'react-native';

/**
 * Says that `view` grew by `grown` while it was typed in. The scrolling screen
 * around it, if there is one, then keeps its bottom above the keyboard.
 */
export type Reveal = (view: ComponentRef<typeof View> | null, grown: number) => void;

export const RevealContext = createContext<Reveal | null>(null);
