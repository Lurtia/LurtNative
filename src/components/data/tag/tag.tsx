import { type ReactNode } from 'react';
import { View } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { renderIcon } from '../../../lib/icon';
import { fade, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { TagPill, type TagBaseProps } from './tag-pill';
import { tagSizes, type TagSize, type TagTone } from './tag-variants';

export type { TagSize, TagTone };

export interface TagProps extends TagBaseProps {
  /** @default 'neutral' */
  tone?: TagTone;
  /** 24, 28 or 32px high. @default 'sm' */
  size?: TagSize;
  /** A decorative icon before the label. */
  icon?: ReactNode;
  /** A dot in the text colour before the label and the icon. @default false */
  dot?: boolean;
  /**
   * A dot in this colour, for a label whose colour the user picks: `'#7c3aed'`.
   * It shows the dot without `dot`. A disabled tag greys it, so the label has to
   * say what the colour means.
   */
  dotColor?: string;
  /** The label. Text cross-fades when it changes; what does not fit ends in an ellipsis. */
  children?: ReactNode;
}

const swap = fade('quick', 'fast');

export function Tag({
  tone = 'neutral',
  size = 'sm',
  icon,
  dot = false,
  dotColor,
  children,
  ...props
}: TagProps) {
  const box = { width: tagSizes[size].icon, height: tagSizes[size].icon };
  return (
    <TagPill
      {...props}
      tone={tone}
      size={size}
      leading={(color) => (
        <>
          {dot || dotColor ? (
            <AnimatedView
              entering={swap.entering}
              exiting={swap.exiting}
              aria-hidden
              className="items-center justify-center"
              style={box}
            >
              <AnimatedView
                testID="tag-dot"
                className="size-1.5 rounded-full"
                style={[
                  { backgroundColor: (props.disabled ? undefined : dotColor) ?? color },
                  stateTransition(['backgroundColor']),
                ]}
              />
            </AnimatedView>
          ) : null}
          {present(icon) ? (
            <View aria-hidden className="items-center justify-center" style={box}>
              {renderIcon(icon, { size: tagSizes[size].icon, color })}
            </View>
          ) : null}
        </>
      )}
    >
      {children}
    </TagPill>
  );
}
