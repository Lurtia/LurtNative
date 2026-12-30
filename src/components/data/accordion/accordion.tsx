import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import {
  Children,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useMemo,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { View, type ViewProps } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { fade, movement, stateTransition, timing } from '../../../lib/motion';
import { plainText } from '../../../lib/plain-text';
import { useControllableState } from '../../../lib/use-controllable-state';
import { usePresenceList } from '../../../lib/use-presence-list';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Text } from '../../typography/text';

/** Separate tiles, or rows with dividers on one card. */
export type AccordionVariant = 'tiles' | 'plain';

interface AccordionState {
  variant: AccordionVariant;
  value: readonly string[];
  toggle: (value: string) => void;
  disabled: boolean;
}

const AccordionContext = createContext<AccordionState | null>(null);
/** Where an item sits in the list: it rounds its corners and draws its line by it. */
const PlaceContext = createContext({ first: true, last: true });

export interface AccordionProps extends ViewProps {
  /** Added to the list's own classes. */
  className?: string;
  /** Rows are tiles, or plain with dividers on one card. @default 'tiles' */
  variant?: AccordionVariant;
  /** The open items, by their `value`. */
  value?: readonly string[];
  /** The items open at first, when `value` is not given. @default [] */
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
  /** Lets several items be open at once. @default false */
  multiple?: boolean;
  /** @default false */
  disabled?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const none: readonly string[] = [];

/** One section open at a time; pass `multiple` for more. Give the items a `key` and a `value`. */
export function Accordion({
  className,
  variant = 'tiles',
  value: valueProp,
  defaultValue = none,
  onValueChange,
  multiple = false,
  disabled = false,
  children,
  ...props
}: AccordionProps) {
  const [value, setValue] = useControllableState(
    valueProp,
    defaultValue,
    onValueChange as ((next: readonly string[]) => void) | undefined,
  );
  const items = useMemo(() => Children.toArray(children).filter(isValidElement), [children]);
  const { entries, exited, entered } = usePresenceList(items, (item) => item.key!);
  const present = entries.filter((entry) => entry.present);

  const state: AccordionState = {
    variant,
    value,
    disabled,
    toggle: (item) => {
      const open = value.includes(item);
      const next = open
        ? value.filter((each) => each !== item)
        : multiple
          ? [...value, item]
          : [item];
      setValue(next);
    },
  };

  const list = entries.map((entry) => (
    <Collapse
      key={entry.key}
      open={entry.present}
      appear={entry.fresh}
      onOpened={() => entered(entry.key)}
      onClosed={() => exited(entry.key)}
      // The 2px between two tiles go with the item, so none is left behind.
      className={variant === 'tiles' ? 'pt-0.5' : undefined}
    >
      <PlaceContext
        value={{
          first: present[0]?.key === entry.key,
          last: present[present.length - 1]?.key === entry.key,
        }}
      >
        {entry.item}
      </PlaceContext>
    </Collapse>
  ));

  return (
    <AccordionContext value={state}>
      <View
        {...props}
        className={cn(
          'w-full',
          variant === 'plain' && 'rounded-xl bg-surface-raised p-surface shadow-soft-4',
          className,
        )}
      >
        {variant === 'tiles' ? <View className="-mt-0.5">{list}</View> : list}
      </View>
    </AccordionContext>
  );
}

export interface AccordionItemProps extends Omit<ViewProps, 'children'> {
  /** Added to the item's own classes. */
  className?: string;
  /** Names it in the accordion's `value`. */
  value?: string;
  /** The text of the button that opens the item. Long titles wrap. */
  title: ReactNode;
  /** @default false */
  disabled?: boolean;
  /** The answer, shown while the item is open. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const swap = fade('quick', 'fast');

/** The mark at the end of a title: a chevron that turns over, or a plus that becomes a minus. */
function Mark({
  variant,
  open,
  disabled,
}: {
  variant: AccordionVariant;
  open: boolean;
  disabled: boolean;
}) {
  const turn = useSharedValue(open ? 1 : 0);
  const shade = useSharedValue(open ? 1 : 0);
  const muted = useColor(disabled ? 'disabled-text' : 'text-muted');
  const accent = useColor(disabled ? 'disabled-text' : 'accent-text');

  useEffect(() => {
    turn.value = withTiming(open ? 1 : 0, movement('base'));
    shade.value = withTiming(open ? 1 : 0, timing('base'));
  }, [open, turn, shade]);

  const chevron = variant === 'tiles';
  const closed = useAnimatedStyle(() => ({
    opacity: 1 - shade.value,
    transform: chevron ? [{ rotate: `${turn.value * 180}deg` }] : [{ scale: 1 - 0.4 * turn.value }],
  }));
  const opened = useAnimatedStyle(() => ({
    opacity: shade.value,
    transform: chevron
      ? [{ rotate: `${turn.value * 180}deg` }]
      : [{ scale: 0.6 + 0.4 * turn.value }],
  }));
  const Closed = chevron ? ChevronDown : Plus;
  const Opened = chevron ? ChevronDown : Minus;

  return (
    <View aria-hidden className="size-[18px]">
      <AnimatedView className="absolute" style={closed}>
        <Closed size={18} color={muted} />
      </AnimatedView>
      <AnimatedView className="absolute" style={opened}>
        <Opened size={18} color={accent} />
      </AnimatedView>
    </View>
  );
}

/** A title and the answer it opens. */
export function AccordionItem({
  className,
  value: valueProp,
  title,
  disabled: disabledProp = false,
  children,
  ...props
}: AccordionItemProps) {
  const accordion = useContext(AccordionContext);
  if (!accordion) throw new Error('AccordionItem must be inside an Accordion');
  const place = useContext(PlaceContext);
  const id = useId();
  const value = valueProp ?? id;
  const open = accordion.value.includes(value);
  const disabled = accordion.disabled || disabledProp;
  const tiles = accordion.variant === 'tiles';
  const press = usePressState();
  const active = !disabled && (press.pressed || press.hovered);
  const heading = plainText(title);
  const answer = plainText(children);

  return (
    <AnimatedView
      {...props}
      className={cn(
        tiles && 'overflow-hidden rounded-xs bg-row',
        tiles && place.first && 'rounded-t-lg',
        tiles && place.last && 'rounded-b-lg',
        tiles && active && 'bg-row-hover',
        className,
      )}
      style={[stateTransition(['backgroundColor'], press.pressed), props.style]}
    >
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled }}
        aria-expanded={open}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={() => accordion.toggle(value)}
        {...press.handlers}
        className={cn(
          'flex-row items-center gap-3 py-2',
          tiles ? 'min-h-14 pe-4 ps-5' : 'my-0.5 min-h-13 rounded-xs px-4',
          !tiles && active && 'bg-surface-hover',
          !tiles && place.first && 'mt-0 rounded-t-lg',
          !tiles && place.last && !open && 'mb-0 rounded-b-lg',
        )}
        style={stateTransition(['backgroundColor'], press.pressed)}
      >
        <View className="min-w-0 flex-1">
          {heading !== undefined ? (
            <AnimatedText
              key={heading}
              entering={swap.entering}
              exiting={swap.exiting}
              className={cn(
                'text-label-lg font-semibold',
                disabled ? 'text-disabled-text' : 'text-text',
              )}
              style={{ includeFontPadding: false }}
            >
              {heading}
            </AnimatedText>
          ) : (
            title
          )}
        </View>
        <Mark variant={accordion.variant} open={open} disabled={disabled} />
      </AnimatedPressable>
      <Collapse open={open} className={cn(tiles ? 'px-5 pb-4.5' : 'px-4 pb-4')}>
        {answer !== undefined ? (
          <Text size="md" tone={disabled ? 'disabled' : 'muted'}>
            {answer}
          </Text>
        ) : (
          children
        )}
      </Collapse>
      {/* The line under an item: the last one keeps it out of sight. */}
      {tiles ? null : (
        <AnimatedView
          aria-hidden
          className="mx-4 h-px bg-divider"
          style={[{ opacity: place.last ? 0 : 1 }, stateTransition(['opacity'])]}
        />
      )}
    </AnimatedView>
  );
}
