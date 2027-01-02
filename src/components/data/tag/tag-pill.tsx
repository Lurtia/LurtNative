// What Tag and PersonTag share: the pill, its X and how it closes.

import X from 'lucide-react-native/icons/x';
import { useContext, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, View, type ViewProps } from 'react-native';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { drawRuns, plainText, readText } from '../../../lib/plain-text';
import { useColor } from '../../../theme/use-theme';
import { TagGroupContext } from './tag-group-context';
import {
  tagInks,
  tagReach,
  tagSizes,
  tagVariants,
  type TagSize,
  type TagTone,
} from './tag-variants';

export interface TagBaseProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Shows the X that removes the tag. @default true */
  removable?: boolean;
  /** Turns the X off and greys the tag. */
  disabled?: boolean;
  /**
   * Whether the tag is shown. Change this, or remove the tag from a `TagGroup`,
   * rather than unmounting it, so that it can animate out.
   */
  open?: boolean;
  /** Whether it is shown at first, when `open` is not set. @default true */
  defaultOpen?: boolean;
  /** Called with `false` when the X is pressed. */
  onOpenChange?: (open: boolean) => void;
  /**
   * What the X does, said before the tag's text in its accessible name, such as
   * "Remove Design". @default 'Remove'
   */
  removeLabel?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

const swap = fade('quick', 'fast');

export interface TagPillProps extends TagBaseProps {
  size: TagSize;
  tone: TagTone;
  /** Before the label. It takes the colour of the tag while the X is pressed. */
  leading?: (color: string) => ReactNode;
  children?: ReactNode;
}

export function TagPill({
  size,
  tone,
  leading,
  children,
  className,
  removable = true,
  disabled = false,
  open,
  defaultOpen = true,
  onOpenChange,
  removeLabel = 'Remove',
  ...props
}: TagPillProps) {
  const group = useContext(TagGroupContext);
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const [pressed, setPressed] = useState(false);
  const inks = tagInks[tone];
  const sizing = tagSizes[size];
  const color = useColor(disabled ? 'disabled-text' : pressed ? inks.pressedToken : inks.token);
  const text = plainText(children);
  const name = text ?? readText(children) ?? '';

  const remove = () => {
    if (open === undefined) {
      if (group) group.close();
      else setOwn(false);
    }
    onOpenChange?.(false);
  };

  const pill = (
    <AnimatedView
      hitSlop={removable && !disabled ? tagReach : undefined}
      {...props}
      aria-disabled={disabled}
      className={cn(
        tagVariants({ tone, size }),
        pressed && inks.pressed,
        disabled && 'bg-disabled-bg',
        className,
      )}
      style={[stateTransition(['backgroundColor'], pressed), props.style]}
    >
      {leading?.(color)}
      <AnimatedView layout={layout('quick')} className="min-w-0 shrink px-1">
        {text !== undefined ? (
          <AnimatedText
            key={name}
            entering={swap.entering}
            exiting={swap.exiting}
            numberOfLines={1}
            className={cn(
              sizing.text,
              disabled ? 'text-disabled-text' : pressed ? inks.pressedText : inks.text,
            )}
            style={{ includeFontPadding: false }}
          >
            {name}
          </AnimatedText>
        ) : (
          <View className="flex-row items-center">
            {drawRuns(children, (run, key) => (
              <AnimatedText
                key={key}
                numberOfLines={1}
                className={cn(
                  sizing.text,
                  disabled ? 'text-disabled-text' : pressed ? inks.pressedText : inks.text,
                )}
                style={{ includeFontPadding: false }}
              >
                {run}
              </AnimatedText>
            ))}
          </View>
        )}
      </AnimatedView>
      {removable ? (
        <AnimatedView
          entering={swap.entering}
          exiting={swap.exiting}
          layout={layout('quick')}
          className={cn('self-stretch', sizing.edge)}
        >
          <Pressable
            accessibilityRole="button"
            aria-label={name ? `${removeLabel} ${name}` : removeLabel}
            aria-disabled={disabled}
            accessibilityState={{ disabled }}
            disabled={disabled}
            hitSlop={sizing.slop}
            onPress={remove}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            className={cn('flex-1 items-center justify-center rounded-control', sizing.reach)}
          >
            <X size={sizing.icon} color={color} />
          </Pressable>
        </AnimatedView>
      ) : null}
    </AnimatedView>
  );

  // In a group the group animates it out, and the others move up.
  if (group) return shown ? pill : null;
  return (
    <Collapse horizontal open={shown} duration="quick">
      {pill}
    </Collapse>
  );
}
