import { createContext } from 'react';
import type { Gesture } from 'react-native-gesture-handler';

import type { SortableListLabels } from './labels';

export interface SortableRowState {
  labels: SortableListLabels;
  /** It is held, and drawn above the others. */
  lifted: boolean;
  disabled: boolean;
  first: boolean;
  last: boolean;
  /** Drags the row as soon as the finger moves on the handle. */
  handle: ReturnType<typeof Gesture.Pan>;
  /** Moves it by places, for a screen reader. */
  step: (by: number) => void;
}

export const SortableRowContext = createContext<SortableRowState | null>(null);
