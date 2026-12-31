import { choicesAreButtons } from './native-roles';

/** The role and state of a choice that is checked or not, as each platform reads them. */
export function choiceRole(
  role: 'checkbox' | 'radio',
  checked: boolean | 'mixed',
  disabled: boolean,
) {
  if (!choicesAreButtons()) {
    return {
      role: undefined,
      accessibilityRole: role,
      accessibilityState: { checked, disabled },
      'aria-checked': checked,
      'aria-disabled': disabled,
    };
  }
  // One of a few is "selected", as in native pickers and segments. A checkbox says
  // whether it is checked, so that one that is off is told from a plain button.
  const state = role === 'radio' ? { selected: checked === true, disabled } : { checked, disabled };
  return {
    role: undefined,
    accessibilityRole: 'button' as const,
    accessibilityState: state,
    ...(role === 'radio' ? { 'aria-selected': checked === true } : { 'aria-checked': checked }),
    'aria-disabled': disabled,
  };
}
