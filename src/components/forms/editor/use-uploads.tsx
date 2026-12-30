// The files an editor is sending, and the rows that show them.

import Check from 'lucide-react-native/icons/check';
import FileText from 'lucide-react-native/icons/file-text';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import X from 'lucide-react-native/icons/x';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Image, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { withUniwind } from 'uniwind';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { matchesAccept, type PickedFile } from '../../../lib/files';
import { fade, layout, moveTransition } from '../../../lib/motion';
import { useAnnouncement } from '../../../lib/use-announcement';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { IconButton } from '../button/icon-button';
import { LoadingLine } from '../field/loading-line';
import type { EditorLabels } from './labels';
import type { EditorUpload, EditorUploadResult } from './types';

/** How long a finished upload shows its check before the row leaves. */
const DONE_MS = 1000;

export interface Upload {
  id: string;
  file: PickedFile;
  status: 'uploading' | 'done' | 'failed';
  /** Missing while nothing has reported how far it is. */
  progress: number | undefined;
}

export function useUploads({
  onUpload,
  accept,
  onUploaded,
  onUploadingChange,
}: {
  onUpload: EditorUpload | undefined;
  accept: string | undefined;
  /** Puts the file into the text. */
  onUploaded: (result: EditorUploadResult, file: PickedFile) => void;
  onUploadingChange: ((uploading: boolean) => void) | undefined;
}) {
  const prefix = useId();
  const count = useRef(0);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const running = useRef(new Map<string, AbortController>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  // Read when an upload ends, which may be many renders later.
  const latest = useRef({ onUpload, onUploaded, onUploadingChange });
  useLayoutEffect(() => {
    latest.current = { onUpload, onUploaded, onUploadingChange };
  });

  const update = useCallback(
    (id: string, change: Partial<Upload>) =>
      setUploads((all) => all.map((one) => (one.id === id ? { ...one, ...change } : one))),
    [],
  );
  const drop = useCallback(
    (id: string) => setUploads((all) => all.filter((one) => one.id !== id)),
    [],
  );

  const send = useCallback(
    async (id: string, file: PickedFile) => {
      const upload = latest.current.onUpload;
      if (!upload) return;
      const controller = new AbortController();
      running.current.set(id, controller);
      const { signal } = controller;
      try {
        const result = await upload(file, {
          signal,
          onProgress: (progress) => {
            if (!signal.aborted) update(id, { progress });
          },
        });
        if (signal.aborted) return;
        if (!result) return drop(id);
        latest.current.onUploaded(result, file);
        update(id, { status: 'done' });
        const timer = setTimeout(() => {
          timers.current.delete(timer);
          drop(id);
        }, DONE_MS);
        timers.current.add(timer);
      } catch {
        if (!signal.aborted) update(id, { status: 'failed' });
      } finally {
        if (running.current.get(id) === controller) running.current.delete(id);
      }
    },
    [drop, update],
  );

  const add = useCallback(
    (files: readonly PickedFile[]) => {
      if (!latest.current.onUpload) return;
      const taken = files
        .filter((file) => matchesAccept(file, accept))
        .map((file) => ({
          id: `${prefix}${count.current++}`,
          file,
          status: 'uploading' as const,
          progress: undefined,
        }));
      if (taken.length === 0) return;
      setUploads((all) => [...all, ...taken]);
      for (const { id, file } of taken) void send(id, file);
    },
    [accept, prefix, send],
  );

  const remove = (id: string) => {
    running.current.get(id)?.abort();
    running.current.delete(id);
    drop(id);
  };
  const retry = (one: Upload) => {
    update(one.id, { status: 'uploading', progress: undefined });
    void send(one.id, one.file);
  };

  const uploading = uploads.some((one) => one.status === 'uploading');
  const reported = useRef(false);
  useEffect(() => {
    if (reported.current === uploading) return;
    reported.current = uploading;
    latest.current.onUploadingChange?.(uploading);
  }, [uploading]);

  useEffect(() => {
    const controllers = running.current;
    const pending = timers.current;
    return () => {
      for (const controller of controllers.values()) controller.abort();
      for (const timer of pending) clearTimeout(timer);
      // What was on its way is not any more.
      if (!reported.current) return;
      reported.current = false;
      latest.current.onUploadingChange?.(false);
    };
  }, []);

  return { uploads, uploading, add, remove, retry };
}

const Picture = withUniwind(Image);
const motion = fade('quick', 'fast');
const rowLayout = layout('quick');

function Row({
  upload,
  labels,
  disabled,
  onRemove,
  onRetry,
}: {
  upload: Upload;
  labels: EditorLabels;
  disabled: boolean;
  onRemove: () => void;
  onRetry: () => void;
}) {
  const { file, status, progress } = upload;
  const accent = useColor('accent');
  const success = useColor('success');
  const reduced = useReducedMotion();
  const failed = status === 'failed';
  const done = status === 'done';
  useAnnouncement(failed, `${file.name}: ${labels.uploadFailed}`);
  useAnnouncement(done, `${file.name}: ${labels.uploaded}`);
  const image = file.mimeType?.startsWith('image/');
  const meta = failed
    ? labels.uploadFailed
    : done
      ? labels.uploaded
      : progress === undefined
        ? labels.uploading
        : `${Math.round(progress)}%`;

  return (
    <AnimatedView
      entering={motion.entering}
      exiting={motion.exiting}
      layout={rowLayout}
      className="overflow-hidden rounded-lg bg-row"
    >
      <View className="min-h-14 flex-row items-center gap-3 ps-3 pe-1.5">
        {image ? (
          <Picture source={{ uri: file.uri }} className="size-8 rounded-md" />
        ) : (
          <FileText size={18} color={accent} />
        )}
        <View
          accessible
          accessibilityRole={status === 'uploading' ? 'progressbar' : undefined}
          accessibilityValue={
            status === 'uploading' && progress !== undefined
              ? { min: 0, max: 100, now: Math.round(progress) }
              : undefined
          }
          accessibilityLabel={`${file.name}, ${meta}`}
          className="min-w-0 flex-1 py-2"
        >
          <Text size="sm" weight="medium" numberOfLines={1}>
            {file.name}
          </Text>
          <Text size="xs" tone={failed ? 'danger' : 'muted'} numberOfLines={1}>
            {meta}
          </Text>
        </View>
        {failed ? (
          <IconButton
            variant="ghost-neutral"
            aria-label={`${labels.retryUpload} ${file.name}`}
            disabled={disabled}
            onPress={onRetry}
          >
            <RotateCcw />
          </IconButton>
        ) : null}
        {done ? (
          <AnimatedView entering={motion.entering} className="size-8 items-center justify-center">
            <Check size={16} color={success} />
          </AnimatedView>
        ) : (
          <IconButton
            variant="ghost-neutral"
            aria-label={`${labels.removeUpload} ${file.name}`}
            disabled={disabled}
            onPress={onRemove}
          >
            <X />
          </IconButton>
        )}
      </View>
      {status === 'uploading' && progress !== undefined ? (
        <AnimatedView
          className="absolute bottom-0 left-0 h-0.5 bg-accent"
          style={[{ width: `${progress}%` }, moveTransition(['width'], 'base', reduced)]}
        />
      ) : null}
      <LoadingLine loading={status === 'uploading' && progress === undefined} label="" />
    </AnimatedView>
  );
}

export function UploadList({
  uploads,
  remove,
  retry,
  labels,
  disabled,
}: {
  uploads: readonly Upload[];
  remove: (id: string) => void;
  retry: (upload: Upload) => void;
  labels: EditorLabels;
  disabled: boolean;
}) {
  return (
    <AutoHeight>
      <View
        role="list"
        aria-label={uploads.length > 0 ? labels.uploads : undefined}
        className={uploads.length > 0 ? 'gap-2 px-2 pb-2' : undefined}
      >
        {uploads.map((upload) => (
          <Row
            key={upload.id}
            upload={upload}
            labels={labels}
            disabled={disabled}
            onRemove={() => remove(upload.id)}
            onRetry={() => retry(upload)}
          />
        ))}
      </View>
    </AutoHeight>
  );
}
