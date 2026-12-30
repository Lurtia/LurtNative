import { Platform } from 'react-native';

/**
 * Clips as `overflow: hidden` does, but does not limit what the content may
 * measure: under `hidden`, text in a closed box would measure nothing and the box
 * would stay closed. A browser has no such limit, and would show scrollbars.
 */
export const clip = { overflow: Platform.OS === 'web' ? 'hidden' : 'scroll' } as const;
