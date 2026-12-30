import Check from 'lucide-react-native/icons/check';
import {
  useContext,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import type { PressableProps, View, ViewProps } from 'react-native';

import { AnimatedPressable, AnimatedText } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { TagGroupContext } from './tag-group-context';

export type ChoiceChipSize = 'sm' | 'md';

export interface ChoiceChipProps extends Omit<PressableProps, 'children' | 'disabled' | 'style'> {
  className?: string;
  /** 28 or 32px high. @default 'sm' */
  size?: ChoiceChipSize;
  pressed?: boolean;
  /** @default false */
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  /** @default false */
  disabled?: boolean;
  /** The label. It names the chip, so keep it the same whether selected or not. */
  children?: ReactNode;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

const sizes = {
  sm: { box: 'min-h-7', text: 'text-label-sm', icon: 14, slop: 8 },
  md: { box: 'min-h-8', text: 'text-label-md', icon: 16, slop: 6 },
};

/** A small on/off filter: a toggle button, selected when `pressed`. */
export function ChoiceChip({
  className,
  size = 'sm',
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  disabled = false,
  children,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...props
}: ChoiceChipProps) {
  const [selected, setSelected] = useControllableState(
    pressedProp,
    defaultPressed,
    onPressedChange,
  );
  const touch = usePressState({ onPressIn, onPressOut, onHoverIn, onHoverOut });
  const sizing = sizes[size];
  const color = useColor(disabled ? 'disabled-text' : selected ? 'on-accent' : 'text');
  const active = touch.pressed || touch.hovered;
  // Before the check starts to grow, so the chips beside it follow it frame by frame.
  const group = useContext(TagGroupContext);
  const was = useRef(selected);
  useLayoutEffect(() => {
    if (was.current === selected) return;
    was.current = selected;
    group?.resize();
  }, [selected, group]);

  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={{ top: sizing.slop, bottom: sizing.slop }}
      {...props}
      {...touch.handlers}
      onPress={(event) => {
        onPress?.(event);
        setSelected(!selected);
      }}
      disabled={disabled}
      accessibilityState={{ selected, disabled }}
      aria-selected={selected}
      aria-disabled={disabled}
      className={cn(
        'max-w-full flex-row items-center justify-center self-start overflow-hidden rounded-control px-3.5 py-1',
        sizing.box,
        disabled
          ? 'bg-disabled-bg'
          : selected
            ? touch.pressed
              ? 'bg-accent-pressed'
              : active
                ? 'bg-accent-hover'
                : 'bg-accent'
            : touch.pressed
              ? 'bg-neutral-soft'
              : active
                ? 'bg-row-hover'
                : 'bg-row',
        className,
      )}
      style={[stateTransition(['backgroundColor'], touch.pressed), props.style]}
    >
      <Collapse horizontal open={selected} duration="quick" aria-hidden>
        <Check color={color} size={sizing.icon} style={{ marginEnd: 4 }} />
      </Collapse>
      <AnimatedText
        numberOfLines={1}
        className={cn(
          'shrink',
          sizing.text,
          disabled ? 'text-disabled-text' : selected ? 'text-on-accent' : 'text-text',
        )}
        style={[{ includeFontPadding: false }, stateTransition(['color'])]}
      >
        {children}
      </AnimatedText>
    </AnimatedPressable>
  );
}
