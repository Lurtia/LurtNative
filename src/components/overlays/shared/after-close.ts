import { durations } from '../../../theme/tokens';

// How long a window of its own takes to be gone, its fade included.
const gone = durations.fast + 120;

/**
 * Runs what a row of a popup does. A popup in a window of its own has to be gone
 * first: iOS cannot open a dialog over one that is still closing.
 */
export function afterClose(inWindow: boolean, action: (() => void) | undefined) {
  if (!action) return;
  if (inWindow) setTimeout(action, gone);
  else action();
}
