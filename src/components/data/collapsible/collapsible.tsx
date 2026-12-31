import ChevronDown from 'lucide-react-native/icons/chevron-down';
import {
  createContext,
  useContext,
  useEffect,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import { View, type PressableProps, type ViewProps } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { movement, stateTransition } from '../../../lib/motion';
import { plainText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { renderWith } from '../../../lib/render';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Text } from '../../typography/text';

/** A bare header, a tinted tile, or a card. */
export type CollapsibleVariant = 'inline' | 'tile' | 'card';

/** A small button that hugs its label, or a full-width row. */
export type CollapsibleTriggerVariant = 'button' | 'row';

interface CollapsibleState {
  open: boolean;
  toggle: () => void;
  disabled: boolean;
}

const CollapsibleContext = createContext<CollapsibleState | null>(null);

function useCollapsible(part: string) {
  const state = useContext(CollapsibleContext);
  if (!state) throw new Error(`${part} must be inside a Collapsible`);
  return state;
}

/** Points down while closed; turns up, in the accent colour, while open. */
function Chevron({ open, disabled, size }: { open: boolean; disabled: boolean; size: number }) {
  const turn = useSharedValue(open ? 1 : 0);
  const color = useColor(disabled ? 'disabled-text' : open ? 'accent-text' : 'text-muted');
  useEffect(() => {
    turn.value = withTiming(open ? 1 : 0, movement('base'));
  }, [open, turn]);
  const turned = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  return (
    <AnimatedView aria-hidden style={turned}>
      <ChevronDown size={size} color={color} />
    </AnimatedView>
  );
}

export interface CollapsibleTriggerProps extends Omit<PressableProps, 'children' | 'style'> {
  /** Added to the button's own classes. */
  className?: string;
  /** A small button that hugs its label, or a full-width row. @default 'button' */
  variant?: CollapsibleTriggerVariant;
  /** The label. Long labels wrap. */
  children?: ReactNode;
  /**
   * Replaces the button with another one, such as an `IconButton`, which brings
   * its own look and content: `variant` and the chevron are left out.
   */
  render?: ReactElement;
  ref?: Ref<ComponentRef<typeof View>>;
  style?: ViewProps['style'];
}

/** The button that opens and closes a `CollapsiblePanel`. */
export function CollapsibleTrigger({
  className,
  variant = 'button',
  children,
  render,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  disabled: disabledProp,
  ...props
}: CollapsibleTriggerProps) {
  const state = useCollapsible('CollapsibleTrigger');
  const disabled = state.disabled || Boolean(disabledProp);
  const press = usePressState({ onPressIn, onPressOut, onHoverIn, onHoverOut });
  const active = !disabled && (press.pressed || press.hovered);
  const own = {
    ...props,
    accessibilityState: { expanded: state.open, disabled },
    'aria-expanded': state.open,
    'aria-disabled': disabled,
    disabled,
    onPress: (event: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      onPress?.(event);
      state.toggle();
    },
  };
  if (render) {
    return renderWith(render, {
      ...own,
      onPressIn,
      onPressOut,
      ...(children !== undefined && { children }),
    });
  }
  const label = plainText(children);
  const row = variant === 'row';

  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={row ? undefined : { top: 6, bottom: 6 }}
      {...own}
      {...press.handlers}
      className={cn(
        'flex-row items-center',
        row
          ? 'min-h-12 w-full justify-between gap-3 rounded-control-lg bg-row py-3 pe-3.5 ps-4.5'
          : 'min-h-8 max-w-full gap-1.5 self-start rounded-control-sm bg-surface-pressed/0 py-1.5 pe-3 ps-3.5',
        active && (row ? 'bg-row-hover' : 'bg-surface-hover'),
        className,
      )}
      style={[stateTransition(['backgroundColor'], press.pressed), props.style]}
    >
      {label !== undefined ? (
        <Text
          size="md"
          weight="medium"
          tone={disabled ? 'disabled' : 'default'}
          className={cn('shrink', !row && 'text-label-md')}
        >
          {label}
        </Text>
      ) : (
        children
      )}
      <Chevron open={state.open} disabled={disabled} size={16} />
    </AnimatedPressable>
  );
}

export interface CollapsiblePanelProps extends Omit<ViewProps, 'children'> {
  /** Added to the content inside the panel, so that padding and fill open and close with it. */
  className?: string;
  /** Keeps the closed content, so form fields in it keep their values. @default false */
  keepMounted?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The content that opens and closes. Its height eases, also when the content changes. */
export function CollapsiblePanel({ children, ...props }: CollapsiblePanelProps) {
  const state = useCollapsible('CollapsiblePanel');
  const text = plainText(children);
  return (
    <Collapse {...props} open={state.open}>
      {text !== undefined ? (
        <Text size="md" tone="muted">
          {text}
        </Text>
      ) : (
        children
      )}
    </Collapse>
  );
}

export interface CollapsibleProps extends Omit<ViewProps, 'children'> {
  /** Added to the root's own classes. */
  className?: string;
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** @default false */
  disabled?: boolean;
  /**
   * Adds a header with this text, and puts the children in a panel under it.
   * Without it, compose a `CollapsibleTrigger` and a `CollapsiblePanel`.
   */
  title?: ReactNode;
  /** With `title`: a bare header, a tinted tile, or a card. @default 'inline' */
  variant?: CollapsibleVariant;
  /** With `title`: keeps the closed content, so form fields in it keep their values. @default false */
  keepMounted?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const roots: Record<CollapsibleVariant, string> = {
  inline: '',
  tile: 'overflow-hidden rounded-xl bg-row',
  // The header and the content keep 4px from the edge, so their corners are
  // concentric with the card's: 24px less 4px.
  card: 'rounded-xl bg-surface-raised p-1 shadow-elevation-1',
};

const panels: Record<CollapsibleVariant, string> = {
  inline: 'pt-2',
  tile: 'px-2 pb-2',
  card: 'px-4 pb-4',
};

/** The header of a tile or a card, which is the trigger itself. */
function Header({ title, variant }: { title: ReactNode; variant: CollapsibleVariant }) {
  const state = useCollapsible('Collapsible');
  const press = usePressState();
  const active = !state.disabled && (press.pressed || press.hovered);
  const label = plainText(title);
  const inline = variant === 'inline';
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ expanded: state.open, disabled: state.disabled }}
      aria-expanded={state.open}
      aria-disabled={state.disabled}
      disabled={state.disabled}
      onPress={state.toggle}
      {...press.handlers}
      className={cn(
        'w-full flex-row items-center gap-3',
        inline && 'min-h-11 justify-between',
        variant === 'tile' && 'min-h-14 rounded-xl bg-row py-2 pe-4 ps-5',
        variant === 'card' && 'min-h-14 rounded-snug bg-surface-raised px-4 py-2',
        active && variant === 'tile' && 'bg-row-hover',
        active && variant === 'card' && 'bg-surface-hover',
      )}
      style={stateTransition(['backgroundColor'], press.pressed)}
    >
      <View className="min-w-0 flex-1">
        {label !== undefined ? (
          <Text size="md" weight="semibold" tone={state.disabled ? 'disabled' : 'default'}>
            {label}
          </Text>
        ) : (
          title
        )}
      </View>
      {inline ? (
        // A bare header shows where to press: a round button at its end.
        <AnimatedView
          className={cn(
            'size-8 items-center justify-center rounded-control bg-surface-hover',
            active && 'bg-surface-pressed',
          )}
          style={stateTransition(['backgroundColor'], press.pressed)}
        >
          <Chevron open={state.open} disabled={state.disabled} size={16} />
        </AnimatedView>
      ) : (
        <Chevron open={state.open} disabled={state.disabled} size={18} />
      )}
    </AnimatedPressable>
  );
}

/** One region that opens and closes under its own trigger. */
export function Collapsible({
  className,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  title,
  variant = 'inline',
  keepMounted,
  children,
  ...props
}: CollapsibleProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const framed = present(title);

  return (
    <CollapsibleContext value={{ open, toggle: () => setOpen(!open), disabled }}>
      <View {...props} className={cn('w-full min-w-0', framed && roots[variant], className)}>
        {framed ? (
          <>
            <Header title={title} variant={variant} />
            <CollapsiblePanel className={panels[variant]} keepMounted={keepMounted ?? false}>
              {children}
            </CollapsiblePanel>
          </>
        ) : (
          children
        )}
      </View>
    </CollapsibleContext>
  );
}
