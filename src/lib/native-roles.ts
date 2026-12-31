import { Platform } from 'react-native';

/**
 * iOS has no trait for a checkbox or a radio button: an element with such a role
 * is "Other" in its accessibility tree, and Voice Control does not take it for
 * something to press. It stands there as a button, as native choices do. A module
 * of its own, so that Jest can keep the roles that tests ask for.
 */
export function choicesAreButtons() {
  return Platform.OS === 'ios';
}
