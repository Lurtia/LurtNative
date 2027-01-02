import type { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

import { durations } from '../../../theme/tokens';
import type { ButtonProps } from '../../forms/button/button';

/** `add({ type })`; `error` looks like `danger`, and anything else like `neutral`. */
export type ToastType =
  'neutral' | 'success' | 'warning' | 'danger' | 'error' | 'info' | 'loading' | (string & {});

/**
 * The button in a toast: `children` is its label. A press runs it and closes the
 * toast, unless it calls `event.preventDefault()`.
 */
export interface ToastActionProps extends Omit<ButtonProps, 'children'> {
  children?: ReactNode;
  /** The same as `onPress`, under the name of the web library. */
  onClick?: (event: GestureResponderEvent) => void;
}

/** What `add({ data })` understands. */
export interface ToastData {
  /** Shows the X. An update keeps the last value it was given. @default true */
  closeButton?: boolean;
}

export interface ToastOptions {
  /** `add` with the id of a toast that is there updates it. */
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  type?: ToastType;
  /**
   * How long it stays, in milliseconds; `0` for until it is closed. A loading
   * toast stays. The default is the provider's.
   */
  timeout?: number;
  /** A `high` one interrupts a screen reader. @default 'low' */
  priority?: 'low' | 'high';
  actionProps?: ToastActionProps;
  data?: ToastData;
  /** Runs when the toast starts to leave. */
  onClose?: () => void;
  /** Runs once it is gone. */
  onRemove?: () => void;
}

export interface ToastObject extends ToastOptions {
  id: string;
  /** Grows with every update. */
  updateKey: number;
}

type Settled<Result> = string | ToastOptions | ((result: Result) => string | ToastOptions);

/** What a toast manager does. */
export interface ToastActions {
  add: (options: ToastOptions) => string;
  update: (id: string, options: ToastOptions | ((previous: ToastObject) => ToastOptions)) => void;
  /** Without an id, closes them all. */
  close: (id?: string) => void;
  /** A loading toast that turns into a success or an error one. A string is the description. */
  promise: <Value>(
    promise: Promise<Value>,
    options: {
      loading: string | ToastOptions;
      success: Settled<Value>;
      // A rejection is of no known type, and a caller may name the one they expect.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      error: Settled<any>;
    },
  ) => Promise<Value>;
}

/** What `createToastManager` makes, for `toastManager` of a `ToastProvider`. */
export interface ToastManager extends ToastActions {
  subscribe: (listener: () => void) => () => void;
  /** Newest first. */
  getToasts: () => ToastObject[];
}

let sequence = 0;

function resolve<Result>(settled: Settled<Result>, result: Result): ToastOptions {
  const options = typeof settled === 'function' ? settled(result) : settled;
  return typeof options === 'string' ? { description: options } : options;
}

/** A manager to pass as `toastManager`, to add toasts from outside React. */
export function createToastManager(): ToastManager {
  let toasts: ToastObject[] = [];
  const listeners = new Set<() => void>();

  const set = (next: ToastObject[]) => {
    toasts = next;
    listeners.forEach((listener) => listener());
  };

  const update: ToastActions['update'] = (id, options) => {
    set(
      toasts.map((toast) =>
        toast.id === id
          ? {
              ...toast,
              ...(typeof options === 'function' ? options(toast) : options),
              id,
              updateKey: toast.updateKey + 1,
            }
          : toast,
      ),
    );
  };

  const add: ToastActions['add'] = (options) => {
    const id = options.id ?? `lurt-toast-${++sequence}`;
    if (toasts.some((toast) => toast.id === id)) update(id, options);
    else set([{ ...options, id, updateKey: 0 }, ...toasts]);
    return id;
  };

  const close: ToastActions['close'] = (id) => {
    const gone = toasts.filter((toast) => id === undefined || toast.id === id);
    if (gone.length === 0) return;
    set(toasts.filter((toast) => !gone.includes(toast)));
    gone.forEach((toast) => toast.onClose?.());
    if (gone.some((toast) => toast.onRemove)) {
      setTimeout(() => gone.forEach((toast) => toast.onRemove?.()), durations.slow);
    }
  };

  const promise: ToastActions['promise'] = (pending, options) => {
    const id = add({ ...resolve(options.loading, undefined), type: 'loading' });
    return pending.then(
      (value) => {
        update(id, { timeout: undefined, ...resolve(options.success, value), type: 'success' });
        return value;
      },
      (reason: unknown) => {
        update(id, { timeout: undefined, ...resolve(options.error, reason), type: 'error' });
        throw reason;
      },
    );
  };

  return {
    add,
    update,
    close,
    promise,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getToasts: () => toasts,
  };
}
