import { createContext, useContext, useEffect, useId, useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';
import { LayoutAnimationConfig, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition } from '../../../lib/motion';
import { useKeyboardHeight } from '../../../lib/use-keyboard-height';
import type { ToastProviderProps } from './toast';
import { ToastCard, type ToastClock } from './toast-card';
import type { ToastManager } from './toast-manager';

const align = { left: 'items-start', center: 'items-center', right: 'items-end' } as const;
/** The room between two toasts. */
const gap = 12;

interface Scene {
  /** The native windows open over the app, the top one last. */
  windows: readonly string[];
  heights: Readonly<Record<string, number>>;
}

/** What the copies of the stack share, so that they look the same. */
export function createToastStage() {
  let scene: Scene = { windows: [], heights: {} };
  const listeners = new Set<() => void>();
  const set = (next: Partial<Scene>) => {
    scene = { ...scene, ...next };
    listeners.forEach((listener) => listener());
  };
  return {
    clocks: new Map<string, ToastClock>(),
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getScene: () => scene,
    measure: (id: string, height: number) => {
      if (scene.heights[id] !== height) set({ heights: { ...scene.heights, [id]: height } });
    },
    enter: (id: string) => {
      set({ windows: [...scene.windows, id] });
      return () => set({ windows: scene.windows.filter((other) => other !== id) });
    },
  };
}

export const ToastStageContext = createContext<{
  manager: ToastManager;
  stage: ReturnType<typeof createToastStage>;
  props: Omit<ToastProviderProps, 'children' | 'toastManager'>;
} | null>(null);

/**
 * The toasts in one window. A native modal covers those of the app, so it draws
 * a copy of its own in the same place: the copy in the top window is the one to
 * see and swipe, and the only one whose clock runs.
 */
function Stack({ window: here }: { window?: string }) {
  const { manager, stage, props: provided } = useContext(ToastStageContext)!;
  const {
    position = 'bottom-right',
    closeLabel = 'Close',
    limit = 3,
    timeout = 5000,
    className,
    style,
    'aria-label': label = 'Notifications',
    ...props
  } = provided;
  const toasts = useSyncExternalStore(manager.subscribe, manager.getToasts, manager.getToasts);
  const { windows, heights } = useSyncExternalStore(
    stage.subscribe,
    stage.getScene,
    stage.getScene,
  );
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const [edge, side] = position.split('-') as ['top' | 'bottom', keyof typeof align];
  const direction = edge === 'bottom' ? 1 : -1;
  const shown = toasts.slice(0, limit);
  const width = Math.min(340, window.width - 32 - insets.left - insets.right);

  const live = windows.at(-1) === here;
  const covered = !live && (here === undefined || windows.includes(here));

  // One that comes back later starts anew.
  const ids = shown.map((toast) => toast.id).join('\n');
  useEffect(() => {
    const kept = ids.split('\n');
    for (const id of stage.clocks.keys()) if (!kept.includes(id)) stage.clocks.delete(id);
  }, [ids, stage]);

  // The newest one is nearest to the edge, and each sits past the newer ones.
  const stack = shown.map((toast, index) => ({
    toast,
    offset: shown
      .slice(0, index)
      .reduce((sum, newer) => sum + (heights[newer.id] ? heights[newer.id]! + gap : 0), 0),
  }));

  return (
    // As tall as the screen, so that it does not move when the stack changes.
    <AnimatedView
      {...props}
      pointerEvents={covered ? 'none' : 'box-none'}
      accessibilityElementsHidden={covered}
      importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'}
      // Empty, it is nothing for a screen reader to stop at.
      aria-label={shown.length > 0 ? label : undefined}
      className={cn('absolute', className)}
      style={[
        {
          zIndex: 1000,
          left: 16 + insets.left,
          right: 16 + insets.right,
          top: 16 + insets.top,
          bottom: 16 + Math.max(insets.bottom, keyboard),
        },
        moveTransition(['bottom'], 'base', reduced),
        style,
        covered && { opacity: 0 },
      ]}
    >
      {/* Read and drawn from the top of the screen down. */}
      {(edge === 'bottom' ? [...stack].reverse() : stack).map(({ toast, offset }) => (
        <ToastCard
          key={toast.id}
          toast={toast}
          clocks={stage.clocks}
          live={live}
          offset={offset}
          onHeight={stage.measure}
          alignment={align[side]}
          direction={direction}
          side={side === 'left' ? -1 : side === 'right' ? 1 : 0}
          timeout={timeout}
          closeLabel={closeLabel}
          width={width}
          close={manager.close}
        />
      ))}
    </AnimatedView>
  );
}

/** The toasts of the app's own window. */
export function ToastStack() {
  return <Stack />;
}

/**
 * The toasts in a native modal, last in it. `open` from when the modal is on the
 * screen until it starts to leave. Without a `ToastProvider` it is nothing.
 */
export function WindowToasts({ open }: { open: boolean }) {
  const context = useContext(ToastStageContext);
  const id = useId();
  const stage = context?.stage;
  useEffect(() => (open ? stage?.enter(id) : undefined), [open, stage, id]);
  if (!context) return null;
  return (
    // Those of the app are in the same place, so as the window opens they are just
    // there. One added later still comes in.
    <LayoutAnimationConfig skipEntering>
      <Stack window={id} />
    </LayoutAnimationConfig>
  );
}
