import ImageIcon from 'lucide-react-native/icons/image';
import User from 'lucide-react-native/icons/user';
import { useContext, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Image, StyleSheet, View, type ImageProps, type ViewProps } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { keepsOwnLook, renderIcon } from '../../../lib/icon';
import { fade, stateTransition, timing } from '../../../lib/motion';
import { useColor } from '../../../theme/use-theme';
import { AvatarGroupContext } from './avatar-group-context';
import {
  avatarInks,
  avatarSizes,
  avatarVariants,
  type AvatarColor,
  type AvatarSize,
} from './avatar-variants';

export type { AvatarColor, AvatarSize };

export interface AvatarProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** @default 'xs' */
  size?: AvatarSize;
  /** One of the avatar colours, so people in a list differ. Grey without it. */
  color?: AvatarColor | undefined;
  /** The picture. It fades in over the initials or the icon once it has loaded. */
  src?: string | undefined;
  /**
   * Names the whole avatar, which is then read as an image. Leave it out where
   * the name is written next to it: the initials are then not read. In an
   * `AvatarGroup` without it they are, as nothing else says who is there. `''`
   * hides them there too.
   */
  alt?: string;
  /** Up to three letters, or a count such as `+5`. */
  initials?: string | undefined;
  /** Shown when there are no initials. @default <User /> */
  icon?: ReactNode;
  /** Shows the status dot. */
  status?: boolean;
  /** What the dot says to a screen reader. @default 'Online' */
  statusLabel?: string;
  /** For `onLoad`, `onError`, `resizeMode` and the like. */
  imageProps?: Omit<ImageProps, 'source'>;
  ref?: Ref<ComponentRef<typeof View>>;
}

const swap = fade('quick', 'fast');

/** A picture that fades in once it has loaded, over what was there before. */
function Picture({
  uri,
  onLoad,
  onError,
  imageProps,
}: {
  uri: string;
  onLoad: (uri: string) => void;
  onError: () => void;
  imageProps?: Omit<ImageProps, 'source'> | undefined;
}) {
  const opacity = useSharedValue(0);
  const shown = useAnimatedStyle(() => ({ opacity: opacity.value }));
  // Two boxes, so that the fade out does not fight the fade in.
  return (
    <AnimatedView exiting={swap.exiting} className="absolute inset-0">
      <AnimatedView className="absolute inset-0 overflow-hidden rounded-full" style={shown}>
        <Image
          accessibilityIgnoresInvertColors
          {...imageProps}
          testID="avatar-image"
          source={{ uri }}
          // Android would fade it in once more, after its own delay.
          fadeDuration={0}
          style={[StyleSheet.absoluteFill, imageProps?.style]}
          onLoad={(event) => {
            imageProps?.onLoad?.(event);
            opacity.set(withTiming(1, timing('base', 'enter')));
            onLoad(uri);
          }}
          onError={(event) => {
            imageProps?.onError?.(event);
            onError();
          }}
        />
      </AnimatedView>
    </AnimatedView>
  );
}

export function Avatar({
  className,
  size: sizeProp,
  color: colorProp,
  src,
  alt,
  initials,
  icon,
  status = false,
  statusLabel = 'Online',
  imageProps,
  style,
  ...props
}: AvatarProps) {
  const group = useContext(AvatarGroupContext);
  // A component around an avatar may pass on the `size` and `color` an icon
  // would get, such as `16` and a hex colour: neither is one of an avatar's.
  const size = sizeProp && sizeProp in avatarSizes ? sizeProp : (group?.size ?? 'xs');
  const color = colorProp && colorProp in avatarInks ? colorProp : undefined;
  const sizing = avatarSizes[size];
  const ink = useColor(color ? (`avatar-${color}-fg` as const) : initials ? 'text' : 'text-muted');
  const [loaded, setLoaded] = useState<string>();

  // Read once: a name already says who this is, here or written next to it. In a
  // group without one the initials stay read.
  const spoken = alt ? alt : alt === undefined && group ? initials : undefined;
  const label = spoken && status ? `${spoken}, ${statusLabel}` : spoken;
  // One loaded before stays under the new one until that has loaded.
  const pictures = src ? (loaded && loaded !== src ? [loaded, src] : [src]) : [];
  const content = initials ? initials : icon !== undefined ? 'icon' : src ? 'picture' : 'user';

  return (
    <AnimatedView
      accessible={label !== undefined || (status && alt === undefined)}
      accessibilityRole={label ? 'image' : undefined}
      aria-label={label ?? (status && alt === undefined ? statusLabel : undefined)}
      {...props}
      className={cn(avatarVariants({ size, color: color ?? 'neutral' }), className)}
      style={[stateTransition(['backgroundColor']), style]}
    >
      <AnimatedView
        key={content}
        entering={swap.entering}
        exiting={swap.exiting}
        aria-hidden
        className="absolute inset-0 items-center justify-center"
      >
        {initials ? (
          <AnimatedText
            numberOfLines={1}
            allowFontScaling={false}
            className={cn('font-semibold', color ? avatarInks[color] : 'text-text')}
            style={[
              { fontSize: sizing.text, lineHeight: Math.round(sizing.text * 1.3) },
              { includeFontPadding: false },
            ]}
          >
            {initials}
          </AnimatedText>
        ) : (
          renderIcon(icon ?? (src ? <ImageIcon /> : <User />), { size: sizing.icon, color: ink })
        )}
      </AnimatedView>
      {pictures.map((uri) => (
        <Picture
          key={uri}
          uri={uri}
          onLoad={setLoaded}
          // One that fails takes the picture before it away: it is of someone else.
          onError={() => {
            if (uri === src) setLoaded(undefined);
          }}
          imageProps={imageProps}
        />
      ))}
      {/* In a group each circle is cut out of the one under it. */}
      {group ? (
        <View aria-hidden className="absolute inset-0 rounded-full border-2 border-surface" />
      ) : null}
      {status ? (
        <AnimatedView
          testID="avatar-status"
          entering={swap.entering}
          exiting={swap.exiting}
          aria-hidden
          className={cn(
            'absolute end-0 bottom-0 rounded-full border-surface bg-success',
            sizing.dot,
          )}
        />
      ) : null}
    </AnimatedView>
  );
}

keepsOwnLook(Avatar);
