import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { ViewProps } from 'react-native';

import {
  createToastManager,
  type ToastActions,
  type ToastManager,
  type ToastObject,
} from './toast-manager';
import { createToastStage, ToastStack, ToastStageContext } from './toast-stack';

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

/**
 * Holds the toasts and draws them over its children. Put one around the app,
 * inside a `GestureHandlerRootView`; `LurtProvider` does both.
 */
export function ToastProvider({ children, toastManager, ...props }: ToastProviderProps) {
  const [own] = useState(createToastManager);
  const manager = toastManager ?? own;
  const [stage] = useState(createToastStage);

  return (
    <ToastContext value={manager}>
      <ToastStageContext value={{ manager, stage, props }}>
        {children}
        <ToastStack />
      </ToastStageContext>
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
