import Upload from 'lucide-react-native/icons/upload';
import { useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { Pressable, View, type ViewProps } from 'react-native';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { Button } from '../button';
import { usePressState } from '../button/use-press-state';
import { useFieldControl } from '../field/field-context';
import { FileRow, type FileRowProps } from './file-row';
import type { PickedFile } from '../../../lib/files';
import { defaultRejectionMessage, sortFiles, type FileLimits, type FileRejection } from './files';
import type { FilePicker } from './picker';
import { usePickFiles, type SourceLabels } from './use-pick-files';

/** What a `FileUpload` is told about one of its files. */
export type FileRowState = Partial<
  Omit<FileRowProps, 'name' | 'onRemove' | 'onRetry' | 'className' | 'style' | 'ref'>
>;

export interface FileUploadProps extends Omit<ViewProps, 'children'> {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** The first line. @default 'Upload files', or 'Upload a file' without `multiple` */
  title?: string;
  /** The line under it, such as the types and sizes that are taken. */
  description?: string;
  /** @default 'Browse files', or 'Browse file' without `multiple` */
  browseLabel?: string;
  /** The icon in the circle. @default an upload arrow */
  icon?: ReactNode;
  /** Extensions, MIME types and `image/*`, separated by commas. */
  accept?: string;
  /** @default false */
  multiple?: boolean;
  /** The largest file that is taken, in bytes. */
  maxSize?: number;
  /** How many files may be held at once, with `multiple`. */
  maxFiles?: number;
  /** Goes straight to the camera. */
  capture?: 'user' | 'environment';
  value?: readonly PickedFile[];
  /** @default [] */
  defaultValue?: readonly PickedFile[];
  /** Called with all the files to hold. */
  onValueChange?: (files: PickedFile[]) => void;
  /** Called with the files that one choice added: start uploading them here. */
  onFilesAdded?: (files: PickedFile[]) => void;
  /** Called with the files that `accept`, `maxSize` or the count turned down. */
  onFilesRejected?: (rejections: FileRejection[]) => void;
  /** @default such as 'This file is too large' */
  rejectionMessage?: (rejections: readonly FileRejection[], limits: FileLimits) => string;
  /** Marks it invalid. A message takes the place of the title. */
  error?: ReactNode;
  /** @default false */
  disabled?: boolean;
  /** How files are picked. @default that of the `FilePickerProvider` around it */
  picker?: FilePicker;
  /** The rows of the sheet that asks where the file comes from. */
  sourceLabels?: Partial<SourceLabels>;
  /** Shown when the camera or the files cannot be opened. */
  pickErrorMessage?: string;
  /** The name of the list of files. @default 'Files' */
  listLabel?: string;
  /** The state of the row of each file. Without it a file is shown as `done`. */
  getFileState?: (file: PickedFile) => FileRowState | undefined;
  /** Called when a row asks for its file to be removed, or its upload cancelled. */
  onFileRemove?: (file: PickedFile) => void;
  /** Gives failed rows a retry button. */
  onFileRetry?: (file: PickedFile) => void;
}

const none: readonly PickedFile[] = [];
const motion = fade('quick', 'fast');

// A file has nothing to tell two of one name apart, so each object gets a number.
const numbers = new WeakMap<PickedFile, number>();
let last = 0;
function numberOf(file: PickedFile) {
  let number = numbers.get(file);
  if (number === undefined) numbers.set(file, (number = ++last));
  return number;
}

/** A line that fades over to the next one. */
function Swap({ id, children }: { id: string; children: ReactNode }) {
  return (
    <LayoutAnimationConfig skipEntering>
      <AnimatedView
        key={id}
        entering={motion.entering}
        exiting={motion.exiting}
        className="w-full items-center"
      >
        {children}
      </AnimatedView>
    </LayoutAnimationConfig>
  );
}

/**
 * A place to add files from the camera, the photo library or the device, with a
 * row for each file it holds. The uploading is yours: start it in
 * `onFilesAdded` and report it in `getFileState`.
 */
export function FileUpload({
  className,
  title: titleProp,
  description,
  browseLabel: browseProp,
  icon,
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  capture,
  value: valueProp,
  defaultValue = none,
  onValueChange,
  onFilesAdded,
  onFilesRejected,
  rejectionMessage = defaultRejectionMessage,
  error,
  disabled: disabledProp = false,
  picker,
  sourceLabels,
  pickErrorMessage = 'Could not open it. Check the permissions in Settings.',
  listLabel = 'Files',
  getFileState,
  onFileRemove,
  onFileRetry,
  ...props
}: FileUploadProps) {
  const [files, setFiles] = useControllableState<readonly PickedFile[]>(
    valueProp,
    defaultValue,
    onValueChange && ((next) => onValueChange([...next])),
  );
  const [problem, setProblem] = useState('');
  // A file taken away makes room.
  const [count, setCount] = useState(files.length);
  if (count !== files.length) {
    setCount(files.length);
    if (files.length < count && problem) setProblem('');
  }
  const control = useFieldControl({ invalid: present(error), disabled: disabledProp });
  const { disabled } = control;
  const { pressed, hovered, handlers } = usePressState();
  const reduced = useReducedMotion();

  const limits: FileLimits = { accept, maxSize, maxFiles, multiple };
  const { start, sheet } = usePickFiles({
    picker,
    labels: sourceLabels,
    request: {
      accept,
      multiple,
      capture,
      limit: multiple && maxFiles !== undefined ? maxFiles - files.length : undefined,
    },
    onPicked: (incoming) => {
      const result = sortFiles(incoming, files.length, limits);
      setProblem(result.rejected.length ? rejectionMessage(result.rejected, limits) : '');
      if (result.rejected.length) onFilesRejected?.(result.rejected);
      if (!result.accepted.length) return;
      setFiles(multiple ? [...files, ...result.accepted] : result.accepted);
      onFilesAdded?.(result.accepted);
    },
    onError: () => setProblem(pickErrorMessage),
  });

  const title = titleProp ?? (multiple ? 'Upload files' : 'Upload a file');
  const browseLabel = browseProp ?? (multiple ? 'Browse files' : 'Browse file');
  const message = disabled ? '' : typeof error === 'string' && error !== '' ? error : problem;
  const invalid = !disabled && (control.invalid || message !== '');
  useAnnouncement(message !== '', message);
  const ink = useColor(disabled ? 'disabled-text' : invalid ? 'danger' : 'text-muted');

  return (
    <View {...props} className={cn('w-full', className)}>
      {/* A press anywhere opens it too; the button is what a screen reader finds. */}
      <Pressable
        accessible={false}
        disabled={disabled}
        {...handlers}
        onPress={start}
        className="web:outline-none"
      >
        <AutoHeight>
          <AnimatedView
            className={cn(
              'items-center gap-2 rounded-xl border-2 border-dashed p-6',
              disabled
                ? 'border-disabled-text bg-disabled-bg'
                : invalid
                  ? 'border-danger bg-danger-field'
                  : pressed || hovered
                    ? 'border-accent bg-accent-soft'
                    : 'border-line-input bg-surface-raised',
            )}
            style={stateTransition(['backgroundColor', 'borderColor'], pressed)}
          >
            <View
              aria-hidden
              className={cn(
                'size-12 items-center justify-center rounded-full',
                invalid ? 'bg-surface-raised' : 'bg-row',
              )}
            >
              {renderIcon(icon ?? <Upload />, { size: 22, color: ink })}
            </View>
            <View className="w-full gap-2">
              <Swap id={message || title}>
                <Text
                  size="md"
                  weight="semibold"
                  className={cn(
                    'text-center',
                    disabled ? 'text-disabled-text' : message ? 'text-danger' : 'text-text',
                  )}
                >
                  {message || title}
                </Text>
              </Swap>
              {description ? (
                <Text size="xs" tone={disabled ? 'disabled' : 'muted'} className="text-center">
                  {description}
                </Text>
              ) : null}
            </View>
            <View className="pt-1">
              <Button
                variant="secondary"
                disabled={disabled}
                onPress={start}
                accessibilityHint={[control.label, description, message].filter(Boolean).join('. ')}
              >
                {browseLabel}
              </Button>
            </View>
          </AnimatedView>
        </AutoHeight>
      </Pressable>
      <AutoHeight>
        <View role="list" aria-label={listLabel} className={cn(files.length > 0 && 'pt-3')}>
          <LayoutAnimationConfig skipEntering>
            {files.map((file) => {
              const state = getFileState?.(file);
              return (
                <AnimatedView
                  key={numberOf(file)}
                  role="listitem"
                  entering={motion.entering}
                  exiting={motion.exiting}
                  layout={reduced ? undefined : layout('quick')}
                  className="pb-1"
                >
                  <FileRow
                    name={file.name}
                    size={file.size}
                    type={file.mimeType}
                    status="done"
                    {...state}
                    disabled={disabled || state?.disabled}
                    onRemove={() => {
                      setFiles(files.filter((other) => other !== file));
                      onFileRemove?.(file);
                    }}
                    {...(onFileRetry && { onRetry: () => onFileRetry(file) })}
                  />
                </AnimatedView>
              );
            })}
          </LayoutAnimationConfig>
        </View>
      </AutoHeight>
      {sheet}
    </View>
  );
}
