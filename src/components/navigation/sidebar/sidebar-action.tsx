import {
  Children,
  createContext,
  useContext,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import type { PressableProps, View, ViewProps } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout, stateTransition } from '../../../lib/motion';
import { usePressState } from '../../forms/button/use-press-state';
import { InkIcon } from '../internal/ink';
import { Wash } from './wash';

/** The row an action is in: whether it is filled, and how its ink changes with it. */
export const RowContext = createContext<{ filled: boolean; ink?: object }>({ filled: false });

export interface SidebarActionProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  /** The name of the button: it holds an icon alone. */
  'aria-label': string;
  /** A 16px icon. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
  style?: ViewProps['style'];
}

/**
 * A small round button for the `action` of a SidebarItem or a SidebarGroup. It
 * can be the trigger of a menu:
 * `<MenuTrigger render={<SidebarAction aria-label="Team options" />}>`.
 */
export function SidebarAction({ className, children, disabled, ...props }: SidebarActionProps) {
  const { filled, ink } = useContext(RowContext);
  const { pressed, hovered, handlers } = usePressState(props);
  // While what it opened is open, it stays lit.
  const lit = (pressed || hovered || props['aria-expanded'] === true) && !disabled;

  return (
    <AnimatedPressable
      role="button"
      hitSlop={6}
      {...props}
      {...handlers}
      disabled={disabled}
      aria-disabled={Boolean(disabled)}
      className={cn(
        'size-8 items-center justify-center overflow-hidden rounded-control',
        className,
      )}
    >
      <Wash
        shown={lit}
        pressed={pressed}
        className={filled ? 'bg-accent-hover' : 'bg-surface-pressed'}
      />
      <InkIcon
        icon={children}
        size={16}
        color={disabled ? 'disabled-text' : 'text-muted'}
        activeColor="on-accent"
        active={filled}
        transition={ink ?? stateTransition(['opacity'])}
      />
    </AnimatedPressable>
  );
}

/** The actions of a row or of a header. Each fades in and out; the rail hides them all. */
export function SidebarActions({
  hidden,
  children,
  onWidth,
  className,
  end,
}: {
  hidden: boolean;
  children: ReactNode;
  /** How much room they take, for the label to keep clear of them. */
  onWidth: (width: number) => void;
  className?: string;
  end: number;
}) {
  return (
    <AnimatedView
      onLayout={(event) => onWidth(event.nativeEvent.layout.width)}
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      className={cn('absolute top-0 h-11 flex-row items-center', className)}
      style={[{ end, opacity: hidden ? 0 : 1 }, stateTransition(['opacity'], hidden)]}
    >
      <LayoutAnimationConfig skipEntering>
        {Children.toArray(children).map((child, index) => (
          <AnimatedView
            key={(child as { key?: string }).key ?? index}
            {...fade()}
            layout={layout()}
          >
            {child}
          </AnimatedView>
        ))}
      </LayoutAnimationConfig>
    </AnimatedView>
  );
}
