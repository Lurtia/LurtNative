import {
  Children,
  createContext,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Pressable,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type PressableProps,
  type ViewProps,
} from 'react-native';
import {
  FadeIn,
  LayoutAnimationConfig,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { bezier, fade, layout, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations, type ColorToken } from '../../../theme/tokens';
import { usePressState } from '../../forms/button/use-press-state';
import { Indicator } from '../internal/indicator';
import { appear, InkIcon, inkTransition } from '../internal/ink';
import { useIndicator, type Box } from '../internal/use-indicator';
import { tabRole } from '../internal/tab-role';
import { useSelection } from '../internal/use-selection';

/** The Figma `Style` of the tabs. */
export type TabsVariant = 'underline' | 'pill';

interface TabsState {
  variant: TabsVariant;
  value: string | undefined;
  select: (value: string) => void;
}

interface ListState {
  measure: (value: string) => (event: LayoutChangeEvent) => void;
  /** Which tab is under a finger or a pointer, for the fill below the indicator. */
  touch: (value: string, touched: boolean) => void;
  /** Says that a tab is there, until it calls what this returns. */
  join: (value: string, disabled: boolean) => () => void;
}

const TabsContext = createContext<TabsState | null>(null);
const ListContext = createContext<ListState | null>(null);

function useTabs(part: string) {
  const tabs = useContext(TabsContext);
  if (!tabs) throw new Error(`${part} must be inside Tabs`);
  return tabs;
}

/** The value of the first tab, which is selected when nothing says otherwise. */
function firstTab(children: ReactNode): string | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ value?: string; children?: ReactNode }>(child)) continue;
    if (child.type === Tab) return child.props.value;
    const inside = firstTab(child.props.children);
    if (inside !== undefined) return inside;
  }
  return undefined;
}

export interface TabsProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** The Figma `Style` property. @default 'underline' */
  variant?: TabsVariant;
  /** The `value` of the selected tab, when controlled. */
  value?: string;
  /** The `value` of the tab selected at first. @default the first tab */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * Tabs with their panels. Controlled with `value` and `onValueChange`, or
 * uncontrolled with `defaultValue`. The height eases from one panel to the next
 * when the panels are direct children.
 */
export function Tabs({
  className,
  variant = 'underline',
  value: valueProp,
  defaultValue,
  onValueChange,
  children,
  ...props
}: TabsProps) {
  const [own, select] = useControllableState<string | undefined>(
    valueProp,
    defaultValue,
    onValueChange as ((next: string | undefined) => void) | undefined,
  );
  // Kept once there is one, though tabs that are loaded come after the first render.
  const [first, setFirst] = useState(() => firstTab(children));
  const arrived = first === undefined ? firstTab(children) : undefined;
  if (arrived !== undefined) setFirst(arrived);
  const value = own ?? first;
  const all = Children.toArray(children);
  const panels = all.filter((child) => isValidElement(child) && child.type === TabsPanel);
  const rest = all.filter((child) => !panels.includes(child));

  return (
    <TabsContext value={{ variant, value, select }}>
      <View {...props} className={cn('min-w-0 gap-4', className)}>
        {rest}
        {/* Also while there are no tabs yet, so that what comes eases in. */}
        {panels.length > 0 || first === undefined ? (
          <AutoHeight>
            {/* The one shown from the start does not fade in. */}
            <LayoutAnimationConfig skipEntering>{panels}</LayoutAnimationConfig>
          </AutoHeight>
        ) : null}
      </View>
    </TabsContext>
  );
}

export interface TabsListProps extends Omit<ViewProps, 'children'> {
  /** Classes for the row, or for the track of the pill variant. */
  className?: string;
  /** Name it with `aria-label`. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** The room kept beside a tab that is scrolled into view. */
const margin = 32;

const underline = ({ x, y, width, height }: Box): Box => ({
  x: x + 8,
  y: y + height - 2,
  width: Math.max(0, width - 16),
  height: 2,
});

/**
 * The row of tabs. It scrolls sideways when they do not fit. Tabs that are added
 * or removed fade, and the others glide into place. When the selected one is
 * removed, the one before it is selected, and `onValueChange` says so.
 */
export function TabsList({ className, children, ...props }: TabsListProps) {
  const { variant, value, select } = useTabs('TabsList');
  const pill = variant === 'pill';
  const { current, join, place: locate } = useSelection(value, select);
  const indicator = useIndicator(current, pill ? {} : { shape: underline });
  const [touched, setTouched] = useState<string | null>(null);
  const highlight = useIndicator(touched, { glide: false, shape: pill ? undefined : underline });
  const reduced = useReducedMotion();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const view = useRef({ offset: 0, width: 0 });
  const boxes = useRef(new Map<string, { x: number; width: number }>());

  const reveal = useCallback(
    (key: string | undefined, animated: boolean) => {
      const box = key === undefined ? undefined : boxes.current.get(key);
      const { offset, width } = view.current;
      if (!box || width === 0) return;
      const start = box.x - margin;
      const end = box.x + box.width + margin - width;
      if (start < offset) scroll.current?.scrollTo({ x: Math.max(0, start), animated });
      else if (end > offset) scroll.current?.scrollTo({ x: end, animated });
    },
    [scroll],
  );

  useEffect(() => reveal(value, !reduced), [value, reveal, reduced]);

  const { measure: place } = indicator;
  const { measure: mark } = highlight;
  const touch = useCallback((key: string, on: boolean) => {
    setTouched((now) => (on ? key : now === key ? null : now));
  }, []);
  const measure = useCallback(
    (key: string) => (event: LayoutChangeEvent) => {
      const { x, width } = event.nativeEvent.layout;
      const first = !boxes.current.has(key);
      boxes.current.set(key, { x, width });
      locate(key, event);
      place(key)(event);
      mark(key)(event);
      if (first && key === value) reveal(key, false);
    },
    [locate, place, mark, reveal, value],
  );

  return (
    <ListContext value={{ measure, touch, join }}>
      <View
        {...props}
        accessibilityRole="tablist"
        className={cn(
          'max-w-full',
          pill && 'self-start overflow-hidden rounded-control bg-surface-hover',
          className,
        )}
      >
        <ScrollView
          ref={scroll}
          horizontal
          // It is as high as its tabs; a ScrollView would take what it can.
          style={{ flexGrow: 0 }}
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32}
          onScroll={(event) => {
            view.current.offset = event.nativeEvent.contentOffset.x;
          }}
          onLayout={(event) => {
            view.current.width = event.nativeEvent.layout.width;
            reveal(value, false);
          }}
        >
          <View className={cn('flex-row', pill ? 'gap-1 p-1' : 'gap-2')}>
            <Indicator
              style={highlight.style}
              className={pill ? 'rounded-control bg-surface-pressed' : 'rounded-full bg-line-input'}
            />
            {indicator.reduced ? null : (
              <Indicator
                testID="tabs-indicator"
                style={indicator.style}
                className={cn('rounded-full bg-accent', pill && 'rounded-control')}
              />
            )}
            <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>
          </View>
        </ScrollView>
      </View>
    </ListContext>
  );
}

export interface TabProps extends Omit<PressableProps, 'children' | 'style' | 'disabled'> {
  /** Classes for the button. */
  className?: string;
  /** Pairs it with its panel. */
  value: string;
  /** @default false */
  disabled?: boolean;
  /** The label, and icons before or after it. */
  children: ReactNode;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A button that shows the panel with the same `value`. */
export function Tab({
  className,
  value,
  disabled = false,
  children,
  onPress,
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...props
}: TabProps) {
  const tabs = useTabs('Tab');
  const list = useContext(ListContext);
  if (!list) throw new Error('Tab must be inside a TabsList');
  const reduced = useReducedMotion();
  const { pressed, hovered, handlers } = usePressState({
    onPressIn,
    onPressOut,
    onHoverIn,
    onHoverOut,
  });
  const pill = tabs.variant === 'pill';
  const active = tabs.value === value;
  const touched = (pressed || hovered) && !active && !disabled;
  const { touch, join } = list;
  useLayoutEffect(() => join(value, disabled), [join, value, disabled]);
  useEffect(() => {
    touch(value, touched);
    // One removed under a finger takes its fill with it.
    return () => touch(value, false);
  }, [touch, value, touched]);

  const ink: ColorToken = disabled ? 'disabled-text' : touched ? 'text' : 'text-muted';
  const activeInk: ColorToken = pill ? 'on-accent' : 'accent-text';
  const inkClass = disabled
    ? 'text-disabled-text'
    : active
      ? pill
        ? 'text-on-accent'
        : 'text-accent'
      : touched
        ? 'text-text'
        : 'text-text-muted';

  return (
    <AnimatedView
      layout={layout()}
      entering={appear}
      exiting={fade('base').exiting}
      onLayout={list.measure(value)}
    >
      <Pressable
        hitSlop={{ top: 4, bottom: 4 }}
        {...props}
        {...handlers}
        accessibilityRole={tabRole}
        accessibilityState={{ selected: active, disabled }}
        aria-selected={active}
        aria-disabled={disabled}
        disabled={disabled}
        onPress={(event) => {
          onPress?.(event);
          tabs.select(value);
        }}
        className={cn(
          'flex-row justify-center gap-2 web:outline-none web:focus-visible:shadow-focus-accent',
          pill
            ? 'min-h-9 items-center rounded-control px-4 py-1'
            : 'min-h-[37px] items-start rounded-sm px-2 pt-2.5 pb-1.5',
          className,
        )}
      >
        {reduced ? (
          // The selected one paints itself where nothing slides.
          <AnimatedView
            pointerEvents="none"
            className={cn(
              'absolute rounded-full bg-accent',
              pill ? 'inset-0 rounded-control' : 'inset-x-2 bottom-0 h-0.5',
            )}
            style={[{ opacity: active ? 1 : 0 }, stateTransition(['opacity'])]}
          />
        ) : null}
        {Children.toArray(children).map((child, index) =>
          typeof child === 'string' || typeof child === 'number' ? (
            <AnimatedText
              key={index}
              numberOfLines={1}
              className={cn('text-label-md', inkClass)}
              style={[{ includeFontPadding: false }, inkTransition(active)]}
            >
              {child}
            </AnimatedText>
          ) : (
            <InkIcon
              key={(child as ReactElement).key ?? index}
              icon={child}
              size={16}
              color={ink}
              activeColor={disabled ? 'disabled-text' : activeInk}
              active={active}
            />
          ),
        )}
      </Pressable>
    </AnimatedView>
  );
}

const panelIn = FadeIn.duration(durations.quick)
  .delay(durations.instant)
  .easing(bezier('enter'))
  .reduceMotion(ReduceMotion.Never);
const panelOut = fade('quick', 'fast').exiting;

export interface TabsPanelProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Pairs it with its tab. */
  value: string;
  /** Stays mounted while another tab is selected. @default false */
  keepMounted?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** What a tab shows. It cross-fades with the one before it. */
export function TabsPanel({
  className,
  value,
  keepMounted = false,
  children,
  style,
  ...props
}: TabsPanelProps) {
  const active = useTabs('TabsPanel').value === value;
  if (!active && !keepMounted) return null;
  return (
    <AnimatedView
      {...props}
      // The new one waits for the old one to thin out: two texts on top of each
      // other read as noise.
      entering={panelIn}
      exiting={panelOut}
      aria-hidden={!active}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
      pointerEvents={active ? 'auto' : 'none'}
      className={cn('w-full', !active && 'absolute inset-x-0 top-0', className)}
      style={
        keepMounted ? [style, { opacity: active ? 1 : 0 }, stateTransition(['opacity'])] : style
      }
    >
      {children}
    </AnimatedView>
  );
}
