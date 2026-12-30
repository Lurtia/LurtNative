import { cva } from 'class-variance-authority';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type AvatarColor = 'blue' | 'violet' | 'pink' | 'green' | 'amber' | 'cyan';

export const avatarVariants = cva('shrink-0 items-center justify-center rounded-full', {
  variants: {
    size: {
      xs: 'size-5',
      sm: 'size-6',
      md: 'size-8',
      lg: 'size-10',
      xl: 'size-14',
      '2xl': 'size-18',
    },
    color: {
      neutral: 'bg-neutral-soft',
      blue: 'bg-avatar-blue-bg',
      violet: 'bg-avatar-violet-bg',
      pink: 'bg-avatar-pink-bg',
      green: 'bg-avatar-green-bg',
      amber: 'bg-avatar-amber-bg',
      cyan: 'bg-avatar-cyan-bg',
    },
  },
  defaultVariants: { size: 'xs', color: 'neutral' },
});

/** The letters and the icon of each size, and its status dot. */
export const avatarSizes: Record<AvatarSize, { text: number; icon: number; dot: string }> = {
  xs: { text: 8, icon: 11, dot: 'size-1.5 border' },
  sm: { text: 9, icon: 13, dot: 'size-[7px] border' },
  md: { text: 12, icon: 18, dot: 'size-[9px] border' },
  lg: { text: 14, icon: 22, dot: 'size-[11px] border-2' },
  xl: { text: 20, icon: 31, dot: 'size-4 border-2' },
  '2xl': { text: 26, icon: 40, dot: 'size-5 border-[3px]' },
};

export const avatarInks: Record<AvatarColor, string> = {
  blue: 'text-avatar-blue-fg',
  violet: 'text-avatar-violet-fg',
  pink: 'text-avatar-pink-fg',
  green: 'text-avatar-green-fg',
  amber: 'text-avatar-amber-fg',
  cyan: 'text-avatar-cyan-fg',
};
