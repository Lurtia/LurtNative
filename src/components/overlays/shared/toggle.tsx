import {
  cloneElement,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import { Pressable, type PressableProps, type View } from 'react-native';

import { mergeProps } from '../../../lib/render';
import { useControllableState } from '../../../lib/use-controllable-state';

/** What opens, closes, and the parts that do so share. */
export interface Disclosure {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** What it was opened from, for a popup to stand by. */
  anchorRef: RefObject<ComponentRef<typeof View> | null>;
}

export interface TriggerProps extends PressableProps {
  /** The button that opens or closes: `render={<Button />}`. */
  render?: ReactElement;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The state of one that is held by its caller (`open`) or by itself. */
export function useDisclosure(
  open: boolean | undefined,
  defaultOpen: boolean,
  onOpenChange: ((open: boolean) => void) | undefined,
): Disclosure {
  const [current, setOpen] = useControllableState(open, defaultOpen, onOpenChange);
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  return useMemo(() => ({ open: current, setOpen, anchorRef }), [current, setOpen]);
}

/** A context for one kind of disclosure, with its trigger and its close button. */
export function createDisclosure<State extends Disclosure = Disclosure>(root: string) {
  const Context = createContext<State | null>(null);

  function useParts(part: string) {
    const state = useContext(Context);
    if (!state) throw new Error(`${part} must be inside a ${root}`);
    return state;
  }

  return { Context, useParts };
}

const assign = <T,>(ref: Ref<T> | undefined, value: T | null) => {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as RefObject<T | null>).current = value;
};

type ViewRef = Ref<ComponentRef<typeof View>> | undefined;

/** One ref that fills several. */
function useRefs(first: ViewRef, second: ViewRef, third: ViewRef) {
  return useCallback(
    (node: ComponentRef<typeof View> | null) => {
      assign(first, node);
      assign(second, node);
      assign(third, node);
    },
    [first, second, third],
  );
}

/**
 * The element passed as `render`, or a `Pressable`, that opens or closes. The one
 * that opens is also what a popup stands by.
 */
export function Toggle({
  state,
  to,
  render,
  children,
  onPress,
  ref,
  ...props
}: TriggerProps & { state: Disclosure; to: boolean | 'toggle' }) {
  const { open, setOpen, anchorRef } = state;
  const opens = to !== false;
  const theirs = (render?.props as { ref?: Ref<ComponentRef<typeof View>> } | undefined)?.ref;
  const attach = useRefs(anchorRef, ref, theirs);

  const own = {
    ...props,
    ...(opens && { 'aria-expanded': open, collapsable: false }),
    onPress: (event: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      onPress?.(event);
      setOpen(to === 'toggle' ? !open : to);
    },
    ...(children !== undefined && { children }),
  };

  if (!render) {
    return (
      <Pressable accessibilityRole="button" {...own} ref={opens ? attach : ref}>
        {children}
      </Pressable>
    );
  }
  const merged = mergeProps(own, render.props as Record<string, unknown>);
  // The element's own ref is called by ours, so it must not take its place.
  return cloneElement(render, (opens ? { ...merged, ref: attach } : merged) as object);
}
