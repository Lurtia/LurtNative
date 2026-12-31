import CircleCheck from 'lucide-react-native/icons/circle-check';
import FileText from 'lucide-react-native/icons/file-text';
import ImageIcon from 'lucide-react-native/icons/image';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Trash2 from 'lucide-react-native/icons/trash';
import Video from 'lucide-react-native/icons/video';
import X from 'lucide-react-native/icons/x';
import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { IconSwap } from '../../../lib/icon-swap';
import { fade, layout, moveTransition, usePresenceMotion } from '../../../lib/motion';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useColor } from '../../../theme/use-theme';
import { ProgressBar } from '../../feedback/progress';
import { Text } from '../../typography/text';
import { IconButton } from '../button';
import { formatFileSize } from './files';

export type FileRowStatus = 'uploading' | 'done' | 'failed';

export interface FileRowProps {
  /** The name of the file, which also names the row's buttons. */
  name: string;
  /** In bytes. */
  size?: number | undefined;
  /** The MIME type, which picks the icon; without it the end of the name does. */
  type?: string | undefined;
  /** Another icon in place of the one of the type. */
  icon?: ReactNode;
  /** @default 'uploading' */
  status?: FileRowStatus | undefined;
  /** How much is uploaded, from 0 to 100. @default 0 */
  progress?: number | undefined;
  /** The line under the name. @default such as '64% · 12 MB of 19 MB', then the size */
  meta?: string | undefined;
  /** What went wrong, shown when `failed`. @default 'Upload failed. Try again.' */
  error?: string | undefined;
  /** Gives an uploading row a cancel button and a finished or failed one a remove button. */
  onRemove?: (() => void) | undefined;
  /** Gives a failed row a retry button. */
  onRetry?: (() => void) | undefined;
  /** Turns the buttons off. @default false */
  disabled?: boolean | undefined;
  /** @default (name) => `Cancel upload of ${name}` */
  cancelLabel?: (name: string) => string;
  /** @default (name) => `Remove ${name}` */
  removeLabel?: (name: string) => string;
  /** @default (name) => `Retry ${name}` */
  retryLabel?: (name: string) => string;
  /** Names the check mark of a finished upload. @default 'Uploaded' */
  doneLabel?: string;
  /** How a number of bytes is written. @default formatFileSize */
  formatSize?: (bytes: number) => string;
  /** The line under the name while uploading. @default such as '64% · 12 MB of 19 MB' */
  formatProgress?: (progress: number, size: number | undefined) => ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof View>>;
}

function iconOf(type: string | undefined, name: string) {
  if (type?.startsWith('video/') || (!type && /\.(mp4|m4v|mov|webm|avi|mkv)$/i.test(name))) {
    return <Video />;
  }
  if (
    type?.startsWith('image/') ||
    (!type && /\.(png|jpe?g|gif|webp|avif|svg|heic)$/i.test(name))
  ) {
    return <ImageIcon />;
  }
  return <FileText />;
}

const motion = fade('quick', 'fast');

/** One file: its name, how far its upload is, and what can be done about it. */
export function FileRow({
  name,
  size,
  type,
  icon,
  status = 'uploading',
  progress = 0,
  meta,
  error = 'Upload failed. Try again.',
  onRemove,
  onRetry,
  disabled = false,
  cancelLabel = (file) => `Cancel upload of ${file}`,
  removeLabel = (file) => `Remove ${file}`,
  retryLabel = (file) => `Retry ${file}`,
  doneLabel = 'Uploaded',
  formatSize = formatFileSize,
  formatProgress,
  className,
  style,
  ref,
}: FileRowProps) {
  const reduced = useReducedMotion();
  const pop = usePresenceMotion({ scale: 0.6 });
  const uploading = status === 'uploading';
  const failed = status === 'failed';
  const tint = useColor(failed ? 'danger' : 'accent');
  const success = useColor('success');
  useAnnouncement(failed, `${name}: ${error}`);
  // Only an upload that finishes while it is shown is news.
  const [first] = useState(status);
  useAnnouncement(status === 'done' && first !== 'done', `${name}: ${doneLabel}`);

  const share = Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 100) : 0;
  const percent = Math.floor(share);
  const line = failed
    ? error
    : (meta ??
      (uploading
        ? (formatProgress?.(percent, size) ??
          (size === undefined
            ? `${percent}%`
            : `${percent}% · ${formatSize((size * share) / 100)} of ${formatSize(size)}`))
        : size === undefined
          ? ''
          : formatSize(size)));
  const primary = uploading
    ? onRemove && { key: 'cancel', label: cancelLabel(name), Icon: X, run: onRemove }
    : failed && onRetry
      ? { key: 'retry', label: retryLabel(name), Icon: RefreshCw, run: onRetry }
      : onRemove && { key: 'remove', label: removeLabel(name), Icon: Trash2, run: onRemove };

  return (
    <AnimatedView
      ref={ref}
      className={cn(
        'w-full flex-row items-center gap-3 rounded-control-lg py-3 ps-3 pe-2',
        failed ? 'bg-alert-danger' : 'bg-row',
        className,
      )}
      style={[moveTransition(['backgroundColor'], 'base', reduced), style]}
    >
      <View className="size-10 items-center justify-center rounded-full bg-surface-raised">
        {icon ?? renderIcon(iconOf(type, name), { size: 18, color: tint })}
      </View>
      <View className="flex-1 gap-1">
        <Text size="sm" className="text-label-sm" numberOfLines={1} ellipsizeMode="middle">
          {name}
        </Text>
        {line ? (
          <Text
            size="xs"
            tone={failed ? 'danger' : 'muted'}
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {line}
          </Text>
        ) : null}
        <LayoutAnimationConfig skipEntering>
          {uploading ? (
            <AnimatedView entering={motion.entering} exiting={motion.exiting}>
              <ProgressBar value={percent} aria-label={name} className="mt-0.5" />
            </AnimatedView>
          ) : null}
        </LayoutAnimationConfig>
      </View>
      <LayoutAnimationConfig skipEntering>
        {status === 'done' ? (
          <AnimatedView
            entering={pop.entering}
            exiting={pop.exiting}
            accessible
            accessibilityRole="image"
            aria-label={doneLabel}
          >
            <CircleCheck size={18} color={success} />
          </AnimatedView>
        ) : null}
        {failed && onRetry && onRemove ? (
          <AnimatedView
            entering={motion.entering}
            exiting={motion.exiting}
            layout={layout('quick')}
          >
            <IconButton
              variant="ghost"
              disabled={disabled}
              aria-label={removeLabel(name)}
              onPress={onRemove}
            >
              <Trash2 />
            </IconButton>
          </AnimatedView>
        ) : null}
        {primary ? (
          <AnimatedView
            entering={motion.entering}
            exiting={motion.exiting}
            layout={layout('quick')}
          >
            <IconButton
              variant="ghost"
              disabled={disabled}
              aria-label={primary.label}
              onPress={primary.run}
            >
              <PrimaryIcon name={primary.key} Icon={primary.Icon} />
            </IconButton>
          </AnimatedView>
        ) : null}
      </LayoutAnimationConfig>
    </AnimatedView>
  );
}

/** Takes the size and color the button gives what it holds, and swaps the icons. */
function PrimaryIcon({
  name,
  Icon,
  size = 16,
  color,
}: {
  name: string;
  Icon: typeof X;
  size?: number;
  color?: string;
}) {
  return (
    <IconSwap name={name} size={size}>
      <Icon size={size} color={color} />
    </IconSwap>
  );
}
