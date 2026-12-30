import { createContext } from 'react';

/** What a tag or a chip tells the group around it. */
export const TagGroupContext = createContext<{
  close: () => void;
  /** One is changing its width by itself: the others follow it, without a glide of their own. */
  resize: () => void;
} | null>(null);
