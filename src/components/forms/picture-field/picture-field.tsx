import ImageIcon from 'lucide-react-native/icons/image';
import Upload from 'lucide-react-native/icons/upload';
import User from 'lucide-react-native/icons/user';
import { useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { AccessibilityInfo, Image, Pressable, View, type ViewProps } from 'react-native';
import {
  LayoutAnimationConfig,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, timing } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { Button } from '../button';
import { useFieldControl } from '../field/field-context';
import { FieldFrame, type FieldProps } from '../field/field-frame';
import type { PickedFile } from '../../../lib/files';
import {
  defaultRejectionMessage,
  sortFiles,
  type FileLimits,
  type FileRejection,
} from '../file-upload/files';
import type { FilePicker } from '../file-upload/picker';
import { usePickFiles, type SourceLabels } from '../file-upload/use-pick-files';

export interface PictureFieldProps
  extends Omit<ViewProps, 'children'>, Pick<FieldProps, 'label' | 'helper' | 'error'> {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** The address of a saved picture, the file that was picked, or `null` for none. */
  value?: PickedFile | string | null;
  /** @default null */
  defaultValue?: PickedFile | string | null;
  /** Called with the file that was picked, or `null` when the picture is removed. */
  onValueChange?: (value: PickedFile | null) => void;
  /** @default 'circle' */
  shape?: 'circle' | 'square';
  /** The picture is 56 or 80px. @default 'lg' */
  size?: 'md' | 'lg';
  /** Shown while there is no picture, in place of the icon. */
  initials?: string;
  /** Names the picture. Leave it out where the label says enough. */
  alt?: string;
  /** Extensions, MIME types and `image/*`, separated by commas. @default 'image/*' */
  accept?: string;
  /** The largest file that is taken, in bytes. */
  maxSize?: number;
  /** Goes straight to the camera. */
  capture?: 'user' | 'environment';
  /** The button while there is no picture. @default 'Upload photo' */
  uploadLabel?: string;
  /** The button while there is one. @default 'Change photo' */
  changeLabel?: string;
  /** @default 'Remove' */
  removeLabel?: string;
  /** What a screen reader hears after a picture is picked. @default 'Picture selected' */
  selectedMessage?: string;
  /** What a screen reader hears after the picture is removed. @default 'Picture removed' */
  removedMessage?: string;
  /** Called with the files that `accept` or `maxSize` turned down. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** @default such as 'This file is too large' */
  rejectionMessage?: (rejections: readonly FileRejection[], limits: FileLimits) => ReactNode;
  /** @default false */
  disabled?: boolean;
  /** How files are picked. @default that of the `FilePickerProvider` around it */
  picker?: FilePicker;
  /** The rows of the sheet that asks where the picture comes from. */
  sourceLabels?: Partial<SourceLabels>;
  /** Shown when the camera or the library cannot be opened. */
  pickErrorMessage?: string;
}

const sizes = {
  md: { box: 'size-14', radius: 'rounded-lg', icon: 24, text: 'md' },
  lg: { box: 'size-20', radius: 'rounded-xl', icon: 32, text: 'xl' },
} as const;

const motion = fade('base', 'quick');

/** A picture, faded in once there is something to draw. */
function Photo({ source }: { source: string }) {
  const opacity = useSharedValue(0);
  const faded = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <AnimatedView className="size-full bg-row" style={faded}>
      <Image
        source={{ uri: source }}
        className="size-full"
        fadeDuration={0}
        onLoad={() => opacity.set(withTiming(1, timing('base', 'enter')))}
      />
    </AnimatedView>
  );
}

/**
 * Picks the picture of a person or a thing: shows it, and replaces or removes it.
 * It uploads nothing: the file that was picked is its value.
 */
export function PictureField({
  className,
  label,
  helper,
  error,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  shape = 'circle',
  size = 'lg',
  initials,
  alt,
  accept = 'image/*',
  maxSize,
  capture,
  uploadLabel = 'Upload photo',
  changeLabel = 'Change photo',
  removeLabel = 'Remove',
  selectedMessage = 'Picture selected',
  removedMessage = 'Picture removed',
  onFilesRejected,
  rejectionMessage = defaultRejectionMessage,
  disabled: disabledProp = false,
  picker,
  sourceLabels,
  pickErrorMessage = 'Could not open it. Check the permissions in Settings.',
  'aria-label': ariaLabel,
  style,
  ...props
}: PictureFieldProps) {
  // Anything but a picked file or a saved address counts as none.
  const [stored, setValue] = useControllableState<PickedFile | string | null>(
    valueProp,
    defaultValue,
    onValueChange as ((value: PickedFile | string | null) => void) | undefined,
  );
  const value = stored || null;
  const source = typeof value === 'string' ? value : value?.uri;
  const [problem, setProblem] = useState<ReactNode>(null);
  const control = useFieldControl({
    name: ariaLabel ?? readText(label),
    invalid: present(error),
    disabled: disabledProp,
  });
  const { disabled } = control;
  const ink = useColor(disabled ? 'disabled-text' : 'text-muted');

  const limits: FileLimits = { accept, maxSize, multiple: false };
  const { start, sheet } = usePickFiles({
    picker,
    labels: sourceLabels,
    request: { accept, multiple: false, capture },
    onPicked: (incoming) => {
      const result = sortFiles(incoming, value === null ? 0 : 1, limits);
      setProblem(result.rejected.length ? rejectionMessage(result.rejected, limits) : null);
      if (result.rejected.length) onFilesRejected?.(result.rejected);
      const [next] = result.accepted;
      if (!next) return;
      setValue(next);
      if (!result.rejected.length) AccessibilityInfo.announceForAccessibility(selectedMessage);
    },
    onError: () => setProblem(pickErrorMessage),
  });

  const look = sizes[size];
  const Fallback = shape === 'circle' ? User : ImageIcon;
  const shown = disabled ? null : problem;

  return (
    <FieldFrame className={className} style={style} label={label} disabled={disabled}>
      <View
        {...props}
        role="group"
        aria-label={control.label}
        className={cn('w-full flex-row items-center', size === 'lg' ? 'gap-4' : 'gap-3')}
      >
        {/* A press opens the picker too; the button beside it is the control. */}
        <Pressable accessible={false} disabled={disabled} onPress={start}>
          <View
            accessible={source !== undefined && !!alt}
            accessibilityRole="image"
            aria-label={alt}
            className={cn(
              'items-center justify-center overflow-hidden bg-row',
              look.box,
              shape === 'circle' ? 'rounded-full' : look.radius,
              disabled && 'opacity-50',
            )}
          >
            {initials ? (
              <Text size={look.text} weight="semibold" tone="muted" maxFontSizeMultiplier={1.2}>
                {initials}
              </Text>
            ) : (
              <Fallback size={look.icon} color={ink} />
            )}
            {/* The picture fades in over what stood there, and out again. */}
            <LayoutAnimationConfig skipEntering>
              {source ? (
                <AnimatedView key={source} exiting={motion.exiting} className="absolute inset-0">
                  <Photo source={source} />
                </AnimatedView>
              ) : null}
            </LayoutAnimationConfig>
          </View>
        </Pressable>
        <View className="flex-1">
          <FieldFrame helper={helper} error={shown ?? error} disabled={disabled}>
            <View className="flex-row flex-wrap items-center gap-2">
              <LayoutAnimationConfig skipEntering>
                <Button
                  variant={value === null ? 'primary' : 'secondary'}
                  {...(value === null && { leadingIcon: <Upload /> })}
                  disabled={disabled}
                  onPress={start}
                  accessibilityHint={control.label}
                >
                  {value === null ? uploadLabel : changeLabel}
                </Button>
                {value !== null ? (
                  <AnimatedView entering={motion.entering} exiting={motion.exiting}>
                    <Button
                      variant="ghost"
                      disabled={disabled}
                      onPress={() => {
                        setValue(null);
                        setProblem(null);
                        AccessibilityInfo.announceForAccessibility(removedMessage);
                      }}
                    >
                      {removeLabel}
                    </Button>
                  </AnimatedView>
                ) : null}
              </LayoutAnimationConfig>
            </View>
          </FieldFrame>
        </View>
      </View>
      {sheet}
    </FieldFrame>
  );
}
