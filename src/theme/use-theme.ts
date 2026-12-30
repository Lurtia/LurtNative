import { useCSSVariable, useUniwind } from 'uniwind';

import { colors, type ColorToken, type ThemeName } from './tokens';

/** `light` or `dark`, as Uniwind has it now. */
export function useThemeName(): ThemeName {
  const { theme } = useUniwind();
  return theme === 'dark' ? 'dark' : 'light';
}

/**
 * A theme colour as a value, for what takes no class: icons, SVG and native
 * props. An app's own `--color-*` wins.
 */
export function useColor(token: ColorToken): string {
  const theme = useThemeName();
  const value = useCSSVariable(`--color-${token}`);
  return typeof value === 'string' ? value : colors[theme][token];
}
