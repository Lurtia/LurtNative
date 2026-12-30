import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import { Keyboard, Platform, useWindowDimensions, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { moveTransition } from '../../../lib/motion';
import { ToastCard } from './toast-card';
import {
  createToastManager,
  type ToastActions,
  type ToastManager,
  type ToastObject,
} from './toast-manager';

/**
 * The corner or edge the stack sits in. `left` and `right` are the start and the
 * end of the line, so they trade places in right-to-left.
 */
export type ToastPosition =
  'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';

export interface ToastProviderProps extends Omit<ViewProps, 'children'> {
  children?: ReactNode;
  /** @default 'bottom-right' */
  position?: ToastPosition;
  /** The accessible name of the X. @default 'Close' */
  closeLabel?: string;
  /** How many show at once; the others wait their turn. @default 3 */
  limit?: number;
  /** How long a toast stays, in milliseconds; `0` for until it is closed. @default 5000 */
  timeout?: number;
  /** A manager of your own, to add toasts from outside React. */
  toastManager?: ToastManager;
  /** For the box that holds the stack. */
  className?: string;
}

export type ToastManagerValue = ToastActions & { toasts: ToastObject[] };

const ToastContext = createContext<ToastManager | null>(null);

const align = { left: 'items-start', center: 'items-center', right: 'items-end' } as const;
/** The room between two toasts. */
const gap = 12;

/** The height of the keyboard, so a stack at the bottom stays above it. */
function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      setHeight(event.endCoordinates.height),
    );
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setHeight(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

/**
 * Holds the toasts and draws them over its children. Put one around the app,
 * inside a `GestureHandlerRootView`; `LurtProvider` does both.
 */
export function ToastProvider({
  children,
  position = 'bottom-right',
  closeLabel = 'Close',
  limit = 3,
  timeout = 5000,
  toastManager,
  className,
  style,
  'aria-label': label = 'Notifications',
  ...props
}: ToastProviderProps) {
  const [own] = useState(createToastManager);
  const manager = toastManager ?? own;
  const toasts = useSyncExternalStore(manager.subscribe, manager.getToasts, manager.getToasts);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const keyboard = useKeyboardHeight();
  const reduced = useReducedMotion();
  const [edge, side] = position.split('-') as ['top' | 'bottom', keyof typeof align];
  const direction = edge === 'bottom' ? 1 : -1;
  const shown = toasts.slice(0, limit);
  const width = Math.min(340, window.width - 32 - insets.left - insets.right);

  const [heights, setHeights] = useState<Record<string, number>>({});
  const measure = useCallback(
    (id: string, height: number) =>
      setHeights((known) => (known[id] === height ? known : { ...known, [id]: height })),
    [],
  );
  // The newest one is nearest to the edge, and each sits past the newer ones.
  const stack = shown.map((toast, index) => ({
    toast,
    offset: shown
      .slice(0, index)
      .reduce((sum, newer) => sum + (heights[newer.id] ? heights[newer.id]! + gap : 0), 0),
  }));

  return (
    <ToastContext value={manager}>
      {children}
      {/* As tall as the screen, so that it does not move when the stack changes. */}
      <AnimatedView
        {...props}
        pointerEvents="box-none"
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
        ]}
      >
        {/* Read and drawn from the top of the screen down. */}
        {(edge === 'bottom' ? [...stack].reverse() : stack).map(({ toast, offset }) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            offset={offset}
            onHeight={measure}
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
    </ToastContext>
  );
}

/** Inside a `ToastProvider`: the toasts, and `add`, `update`, `close` and `promise`. */
export function useToastManager(): ToastManagerValue {
  const manager = useContext(ToastContext);
  if (!manager) throw new Error('useToastManager must be inside a ToastProvider');
  const toasts = useSyncExternalStore(manager.subscribe, manager.getToasts, manager.getToasts);
  const { add, update, close, promise } = manager;
  return { toasts, add, update, close, promise };
}
