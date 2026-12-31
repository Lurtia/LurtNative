import Camera from 'lucide-react-native/icons/camera';
import FolderOpen from 'lucide-react-native/icons/folder-open';
import ImageIcon from 'lucide-react-native/icons/image';
import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { AnimatedPressable } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { usePressState } from '../button/use-press-state';
import type { PickedFile } from '../../../lib/files';
import {
  FilePickerContext,
  sourcesFor,
  type FilePicker,
  type FileSource,
  type PickRequest,
} from './picker';

export type SourceLabels = Record<FileSource, string>;

const words: SourceLabels = {
  camera: 'Take photo',
  library: 'Photo library',
  files: 'Choose files',
};

const icons = { camera: Camera, library: ImageIcon, files: FolderOpen };

function SourceRow({
  source,
  label,
  onPress,
}: {
  source: FileSource;
  label: string;
  onPress: () => void;
}) {
  const { pressed, hovered, handlers } = usePressState();
  const ink = useColor('text');
  const Icon = icons[source];
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...handlers}
      onPress={onPress}
      className={cn(
        'h-14 flex-row items-center gap-3 rounded-control-lg px-4 web:outline-none',
        pressed || hovered ? 'bg-row-hover' : 'bg-row',
      )}
      style={stateTransition(['backgroundColor'], pressed)}
    >
      <Icon size={20} color={ink} />
      <Text size="md" weight="medium">
        {label}
      </Text>
    </AnimatedPressable>
  );
}

/**
 * Opens the camera, the photo library or the file browser, asking which in a
 * sheet when there is more than one. Draw `sheet` somewhere.
 */
export function usePickFiles({
  picker: own,
  request,
  labels,
  onPicked,
  onError,
}: {
  picker: FilePicker | undefined;
  request: PickRequest;
  labels?: Partial<SourceLabels> | undefined;
  onPicked: (files: PickedFile[]) => void;
  onError: (error: unknown) => void;
}) {
  const around = useContext(FilePickerContext);
  const picker = own ?? around;
  const sources = sourcesFor(picker, request.accept);
  const [open, setOpen] = useState(false);
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Picking takes a while: what is done with the files is what applies then.
  const latest = useRef({ onPicked, onError });
  useLayoutEffect(() => {
    latest.current = { onPicked, onError };
  });

  const run = async (source: FileSource) => {
    const pick = picker?.[source];
    if (!pick || busy.current) return;
    busy.current = true;
    try {
      const files = await pick(request);
      if (files.length) latest.current.onPicked(files);
    } catch (error) {
      latest.current.onError(error);
    } finally {
      busy.current = false;
    }
  };

  const start = () => {
    if (request.capture && picker?.camera) void run('camera');
    else if (sources.length === 1) void run(sources[0]!);
    else if (sources.length > 1) setOpen(true);
    else {
      console.warn(
        'No file picker: pass `picker`, or wrap the app in <FilePickerProvider> with expoFilePicker().',
      );
    }
  };

  const sheet =
    sources.length > 1 ? (
      <BottomPanel open={open} onOpenChange={setOpen} contentClassName="px-4">
        <View className="gap-2">
          {sources.map((source) => (
            <SourceRow
              key={source}
              source={source}
              label={labels?.[source] ?? words[source]}
              onPress={() => {
                setOpen(false);
                // The sheet is out of the way before the system's own comes up.
                clearTimeout(timer.current);
                timer.current = setTimeout(() => void run(source), durations.slow);
              }}
            />
          ))}
        </View>
      </BottomPanel>
    ) : null;

  return { start, sheet };
}
