import { createContext, useContext } from 'react';
import { I18nManager, type ViewStyle } from 'react-native';

import type { ButtonSize, ButtonVariant } from '../button/button-styles';

export type ButtonGroupVariant = Extract<ButtonVariant, 'primary' | 'secondary' | 'soft'>;

/** What a `ButtonGroup` tells one of its buttons. */
export interface ButtonGroupMember {
  variant: ButtonGroupVariant;
  size: ButtonSize;
  disabled: boolean;
  vertical: boolean;
  first: boolean;
  last: boolean;
}

export const ButtonGroupContext = createContext<ButtonGroupMember | null>(null);

/** The corners at the ends of the group, by size. */
const outer: Record<ButtonSize, number> = { '2xs': 12, xs: 14, sm: 16, md: 20, lg: 24 };
const inner = 6;

const corners = [
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
] as const;

/** For a button's transition, so that its corners ease when the group changes. */
export const cornerProperties: string[] = [...corners];

/** Round at the ends of the group, nearly square between two members. */
function memberCorners({ size, vertical, first, last }: ButtonGroupMember): ViewStyle {
  const rtl = I18nManager.isRTL;
  const start = first ? outer[size] : inner;
  const end = last ? outer[size] : inner;
  const [left, right] = rtl ? [end, start] : [start, end];
  return vertical
    ? {
        borderTopLeftRadius: start,
        borderTopRightRadius: start,
        borderBottomLeftRadius: end,
        borderBottomRightRadius: end,
      }
    : {
        borderTopLeftRadius: left,
        borderBottomLeftRadius: left,
        borderTopRightRadius: right,
        borderBottomRightRadius: right,
      };
}

export function useButtonGroup() {
  const member = useContext(ButtonGroupContext);
  return member ? { ...member, corners: memberCorners(member) } : null;
}
