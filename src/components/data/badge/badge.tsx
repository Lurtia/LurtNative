import { type ReactNode, type Ref, type ComponentRef } from 'react';
import { Children, isValidElement } from 'react';
import { View, type ViewProps } from 'react-native';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { badgeInks, badgeVariants, type BadgeTone, type BadgeVariant } from './badge-variants';

export interface BadgeProps extends ViewProps {
  className?: string;
  /** @default 'soft' */
  variant?: BadgeVariant;
  /** @default 'neutral' */
  tone?: BadgeTone;
  /** A dot in the text colour before the label. @default false */
  dot?: boolean;
  /**
   * A dot in this colour, for a label whose colour the user picks: `'#7c3aed'`.
   * It shows the dot without `dot`. The label has to say what the colour means.
   */
  dotColor?: string;
  /** The label: text, or text with icons. One that changes cross-fades. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const motion = fade('quick', 'fast');

export function Badge({
  className,
  variant = 'soft',
  tone = 'neutral',
  dot = false,
  dotColor,
  children,
  ...props
}: BadgeProps) {
  const [inkClass, inkToken] = badgeInks[variant][tone];
  const ink = useColor(inkToken);
  // Text put together from several parts is one label.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const label = isText ? parts.join('') : '';

  const text = (content: ReactNode, key?: string | number) => (
    <AnimatedText
      key={key}
      entering={motion.entering}
      exiting={motion.exiting}
      numberOfLines={1}
      className={cn('shrink text-label-xs', inkClass)}
      style={{ includeFontPadding: false }}
    >
      {content}
    </AnimatedText>
  );

  return (
    <View {...props} className={cn(badgeVariants({ variant, tone }), className)}>
      {dot || dotColor ? (
        <AnimatedView
          testID="badge-dot"
          aria-hidden
          entering={motion.entering}
          exiting={motion.exiting}
          className="size-1.5 rounded-full"
          style={[{ backgroundColor: dotColor ?? ink }, stateTransition(['backgroundColor'])]}
        />
      ) : null}
      {isText ? (
        text(label, label)
      ) : (
        <AnimatedView layout={layout('quick')} className="shrink flex-row items-center gap-1">
          {parts.map((part, index) =>
            isValidElement(part) ? renderIcon(part, { size: 12, color: ink }) : text(part, index),
          )}
        </AnimatedView>
      )}
    </View>
  );
}
