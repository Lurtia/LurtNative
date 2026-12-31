import { type ComponentRef, type Ref } from 'react';
import { Linking, type Text as NativeText, type TextProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { Text } from '../text/text';

/** Besides these, takes the props of React Native's `Text`. */
export interface MarkdownLinkProps extends TextProps {
  className?: string;
  ref?: Ref<ComponentRef<typeof NativeText>>;
  /** Where it leads. Without one it is plain text. */
  href?: string | undefined;
  title?: string | undefined;
  /** Called in place of opening the address with `Linking`. */
  onLinkPress?: ((href: string) => void) | undefined;
}

/**
 * A link as `Markdown` draws it, for a component of your own that changes only
 * some links.
 */
export function MarkdownLink({
  href,
  title,
  onLinkPress,
  onPress,
  className,
  style,
  ...props
}: MarkdownLinkProps) {
  if (!href) return <Text {...props} size="md" className={className} style={style} />;
  return (
    <Text
      accessibilityRole="link"
      accessibilityHint={title}
      size="md"
      tone="accent"
      {...props}
      className={cn('underline', className)}
      style={style}
      onPress={(event) => {
        onPress?.(event);
        if (onLinkPress) return onLinkPress(href);
        Linking.openURL(href).catch(() => {});
      }}
    />
  );
}
