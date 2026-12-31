import { useRef } from 'react';

/**
 * Runs a file picker of the app's: one at a time, so that a second press does
 * not open another over it, and a failure is not left unhandled.
 */
export function useOneAtATime() {
  const busy = useRef(false);
  return async <T>(run: () => T | PromiseLike<T>): Promise<T | undefined> => {
    if (busy.current) return undefined;
    busy.current = true;
    try {
      return await run();
    } catch (error) {
      console.warn('The files could not be picked.', error);
      return undefined;
    } finally {
      busy.current = false;
    }
  };
}
