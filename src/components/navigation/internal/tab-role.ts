import { Platform } from 'react-native';

/**
 * The role of a tab. iOS has no trait for one, and without one VoiceOver does not
 * tell it apart from text.
 */
export const tabRole = Platform.OS === 'ios' ? 'button' : 'tab';
