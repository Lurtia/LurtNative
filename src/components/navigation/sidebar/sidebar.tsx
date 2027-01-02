import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import Menu from 'lucide-react-native/icons/menu';
import Search from 'lucide-react-native/icons/search';
import {
  Children,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import {
  I18nManager,
  Linking,
  ScrollView,
  StyleSheet,
  View,
  type PressableProps,
  type ViewProps,
} from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { fade, moveTransition, stateTransition } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { Backdrop } from '../../overlays/shared/backdrop';
import { Indicator } from '../internal/indicator';
import { InkIcon } from '../internal/ink';
import { RowContext, SidebarAction, SidebarActions } from './sidebar-action';
import {
  LayoutContext,
  SidebarContext,
  useSidebarContext,
  type LayoutState,
  type SidebarMode,
  type SidebarState,
} from './sidebar-context';
import { Entries, Fold, OffsetContext } from './sidebar-fold';
import { arrival, useTravel } from './use-travel';
import { Wash } from './wash';

/** How tall and roomy the rows are. */
export type SidebarDensity = 'default' | 'compact';

/** A raised card of its own, or part of the page beside a `SidebarContent`. */
export type SidebarVariant = 'floating' | 'docked';

// A finger gets 44pt rows in both densities.
const row = 44;
// Rows fold and shrink into the rail by their height, so the text stops growing where they end.
const maxScale = 1.2;
const widths = {
  floating: { expanded: 264, rail: 60, padding: 8 },
  docked: { expanded: 240, rail: 68, padding: 12 },
};
const sizes = {
  default: { icon: 20, pad: 16, end: 10, indent: 20, gap: 12, groupGap: 20 },
  compact: { icon: 16, pad: 10, end: 6, indent: 16, gap: 8, groupGap: 12 },
};

interface NavState {
  place: (key: string, y: number) => void;
  /** A closed branch holding the current page takes the pill in its place. */
  standIn: (key: string) => () => void;
  /** The row the pill is on its way to, which does not paint itself yet. */
  awaited: string | null;
  /** Nothing may slide, so the fills of the rows cross-fade. */
  still: boolean;
}

const NavContext = createContext<NavState | null>(null);

interface BranchState {
  depth: number;
  visible: boolean;
  /** Says that the current page is in here. The returned function takes it back. */
  mark: () => () => void;
}

const BranchContext = createContext<BranchState | null>(null);

export interface SidebarProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Whether the sidebar is an icon rail, when controlled. */
  collapsed?: boolean;
  /** Starts as an icon rail, when uncontrolled. @default false */
  defaultCollapsed?: boolean;
  /** Called when a part of the sidebar asks to collapse or expand it. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Which of the three modes it is in, when controlled. It wins over `collapsed`. */
  mode?: SidebarMode;
  /** The mode it starts in, when uncontrolled. @default from `defaultCollapsed` */
  defaultMode?: SidebarMode;
  /** Called when a part of the sidebar asks for another mode. */
  onModeChange?: (mode: SidebarMode) => void;
  /**
   * `floating` is a raised card. `docked` has no background and belongs to the
   * page. Its rail keeps open branches open.
   * @default 'floating'
   */
  variant?: SidebarVariant;
  /** The `value` of the active item, when controlled. An empty string marks none. */
  value?: string;
  /** The `value` of the item that starts active, when uncontrolled. */
  defaultValue?: string;
  /** Called with the `value` of an item that is pressed and was not active. */
  onValueChange?: (value: string) => void;
  /** @default 'default' */
  density?: SidebarDensity;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * The navigation of an app. In a `SidebarLayout` it is a swipeable drawer on a
 * phone and a permanent column, with a rail, on a tablet.
 */
export function Sidebar({
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  mode: modeProp,
  defaultMode,
  onModeChange,
  variant = 'floating',
  value: valueProp,
  defaultValue = '',
  onValueChange,
  density = 'default',
  className,
  style,
  children,
  ...props
}: SidebarProps) {
  const layout = useContext(LayoutContext);
  const drawer = layout?.drawer ?? false;
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [ownMode, setOwnMode] = useState<SidebarMode>(
    defaultMode ?? (defaultCollapsed ? 'rail' : 'expanded'),
  );
  const asked =
    modeProp ?? (collapsedProp === undefined ? ownMode : collapsedProp ? 'rail' : 'expanded');
  // A drawer is always shown in full.
  const mode = drawer ? 'expanded' : asked;
  const [value, setValue] = useControllableState(valueProp, defaultValue);

  // Hidden, it keeps the layout it had, so that nothing in it changes on its way.
  const [shownMode, setShownMode] = useState(mode === 'rail' ? 'rail' : 'expanded');
  if (mode !== 'hidden' && mode !== shownMode) setShownMode(mode);
  const collapsed = (mode === 'hidden' ? shownMode : mode) === 'rail';
  const hidden = mode === 'hidden';
  const docked = variant === 'docked';

  const setMode = (next: SidebarMode) => {
    if (drawer) {
      if (next !== 'expanded') layout?.setOpen(false);
      return;
    }
    if (next === asked) return;
    if (modeProp === undefined && collapsedProp === undefined) setOwnMode(next);
    onModeChange?.(next);
    if (next !== 'hidden' && (next === 'rail') !== collapsed) onCollapsedChange?.(next === 'rail');
  };

  const state: SidebarState = {
    mode,
    setMode,
    collapsed,
    setCollapsed: (next) => setMode(next ? 'rail' : 'expanded'),
    compact: density === 'compact',
    docked,
    value,
    select: (next) => {
      if (drawer) layout?.setOpen(false);
      if (next === value) return;
      setValue(next);
      onValueChange?.(next);
    },
  };

  // Lets a trigger beside the sidebar work it.
  const register = layout?.register;
  const toggle = useRef(() => {});
  useEffect(() => {
    toggle.current = () => setMode(mode === 'expanded' ? 'rail' : 'expanded');
  });
  const expanded = mode === 'expanded';
  useEffect(() => {
    register?.({ expanded, toggle: () => toggle.current() });
    return () => register?.(null);
  }, [register, expanded]);

  const size = widths[variant];
  const width = drawer
    ? (layout?.drawerWidth ?? size.expanded)
    : size[collapsed ? 'rail' : 'expanded'];
  const safe = layout?.safeArea ?? false;
  const inLayout = layout !== null;
  const away = drawer && !layout?.open;

  return (
    <SidebarContext value={state}>
      {drawer && layout ? <Shade layout={layout} /> : null}
      <Panel
        layout={drawer ? layout : null}
        style={[
          drawer
            ? styles.drawer
            : inLayout && {
                marginTop: (safe ? insets.top : 0) + (docked ? 0 : 8),
                marginBottom: (safe ? insets.bottom : 0) + (docked ? 0 : 8),
                marginStart: (safe ? insets.left : 0) + (docked ? 0 : 8),
                ...moveTransition(['marginTop', 'marginBottom', 'marginStart'], 'base', reduced),
              },
        ]}
      >
        <AnimatedView
          {...props}
          aria-label={props['aria-label'] ?? 'Sidebar'}
          accessibilityViewIsModal={drawer && !away}
          accessibilityElementsHidden={hidden || away}
          importantForAccessibility={hidden || away ? 'no-hide-descendants' : 'auto'}
          onAccessibilityEscape={drawer ? () => layout?.setOpen(false) : undefined}
          pointerEvents={hidden || away ? 'none' : 'auto'}
          className={cn(
            // As tall as its place, without collapsing where that is not set.
            'shrink grow',
            drawer && 'rounded-e-xl bg-surface-raised',
            drawer && !away && 'shadow-soft-4',
            !drawer && 'rounded-xl',
            // Docked, it is the same colour made clear: a fade from `transparent`
            // would pass through grey.
            !drawer && (docked ? 'bg-surface-raised/0' : 'bg-surface-raised shadow-soft-4'),
            className,
          )}
          style={[
            { width, marginStart: hidden ? -width : 0, opacity: hidden ? 0 : 1 },
            // Under reduced motion it takes its place at once and only fades.
            reshape(['width', 'marginStart'], ['opacity', 'backgroundColor', 'boxShadow'], reduced),
            style,
          ]}
        >
          <AnimatedView
            className={cn('shrink grow overflow-hidden', drawer ? 'rounded-e-xl' : 'rounded-xl')}
            style={[
              { padding: size.padding, gap: sizes[density].groupGap },
              moveTransition(['padding', 'gap'], 'base', reduced),
              drawer &&
                safe && {
                  paddingTop: insets.top + size.padding,
                  paddingBottom: insets.bottom + size.padding,
                  paddingStart: insets.left + size.padding,
                },
            ]}
          >
            {children}
          </AnimatedView>
        </AnimatedView>
      </Panel>
    </SidebarContext>
  );
}

/** Carries the drawer in and out; beside a page it is only a box. */
function Panel({
  layout,
  style,
  children,
}: {
  layout: LayoutState | null;
  style: ViewProps['style'];
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const progress = layout?.progress;
  const width = layout?.drawerWidth ?? 0;
  const side = I18nManager.isRTL ? -1 : 1;
  const moving = useAnimatedStyle(() => {
    if (!progress) return { opacity: 1, transform: [{ translateX: 0 }] };
    const out = progress.value;
    // Under reduced motion the drawer fades where it is.
    return {
      opacity: reduced ? out : 1,
      transform: [{ translateX: side * (reduced ? (out > 0 ? 0 : -1) : out - 1) * width }],
    };
  });

  return (
    <Animated.View pointerEvents="box-none" style={[style, moving]}>
      {children}
    </Animated.View>
  );
}

/** The one of the drawers, under this one and over the page. */
function Shade({ layout }: { layout: LayoutState }) {
  return (
    <View
      style={styles.backdrop}
      pointerEvents={layout.open ? 'auto' : 'none'}
      accessibilityElementsHidden={!layout.open}
      importantForAccessibility={layout.open ? 'auto' : 'no-hide-descendants'}
    >
      <Backdrop
        progress={layout.progress}
        label="Close sidebar"
        onPress={() => layout.setOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  drawer: { position: 'absolute', top: 0, bottom: 0, start: 0, zIndex: 20 },
  backdrop: { ...StyleSheet.absoluteFill, zIndex: 10 },
});

/**
 * A change of size or place with a fade. Under reduced motion the first jumps,
 * and the fade stays.
 */
function reshape(moved: string[], faded: string[], reduced: boolean) {
  const time = durations.base;
  return {
    ...moveTransition([...moved, ...faded], 'base', false),
    transitionDuration: [...moved.map(() => (reduced ? 0 : time)), ...faded.map(() => time)],
  } as object;
}

/** A label that fades out in the rail, and never wraps or cuts off with dots on the way. */
function RailText({ className, children }: { className: string; children: ReactNode }) {
  return (
    <AnimatedText
      maxFontSizeMultiplier={maxScale}
      numberOfLines={1}
      ellipsizeMode="clip"
      className={className}
      style={[{ includeFontPadding: false }, stateTransition(['color'])]}
    >
      {children}
    </AnimatedText>
  );
}

export interface SidebarHeaderProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** A letter or logo for the round brand mark. */
  mark: ReactNode;
  /** The name of the app or workspace. */
  title?: ReactNode;
  /** A second line under the title. */
  description?: ReactNode;
  /** Usually a `SidebarTrigger`. In the rail it lies over the mark. */
  action?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

export function SidebarHeader({
  mark,
  title,
  description,
  action,
  className,
  ...props
}: SidebarHeaderProps) {
  const { collapsed } = useSidebarContext('SidebarHeader');
  const reduced = useReducedMotion();
  const onAccent = useColor('on-accent');
  const move = (names: string[]) => moveTransition(names, 'base', reduced);

  return (
    <View {...props} className={cn('min-h-10 shrink-0 flex-row items-center', className)}>
      <AnimatedView
        className="size-10 items-center justify-center rounded-full bg-accent"
        style={[{ marginStart: collapsed ? 2 : 4 }, move(['marginStart'])]}
      >
        {typeof mark === 'string' ? (
          <AnimatedText
            maxFontSizeMultiplier={maxScale}
            className="text-body-md-semibold text-on-accent"
          >
            {mark}
          </AnimatedText>
        ) : (
          renderIcon(mark, { size: 20, color: onAccent })
        )}
      </AnimatedView>
      <AnimatedView
        className="min-w-0 flex-1 overflow-hidden"
        accessibilityElementsHidden={collapsed}
        importantForAccessibility={collapsed ? 'no-hide-descendants' : 'auto'}
        style={[
          { marginStart: collapsed ? 0 : 12, opacity: collapsed ? 0 : 1 },
          move(['marginStart', 'opacity']),
        ]}
      >
        <View className={cn('gap-0.5', Boolean(action) && 'me-11')}>
          {title ? <RailText className="text-body-sm-semibold text-text">{title}</RailText> : null}
          {description ? (
            <RailText className="text-body-xs text-text-muted">{description}</RailText>
          ) : null}
        </View>
      </AnimatedView>
      {action ? (
        <AnimatedView
          className="absolute size-10 items-center justify-center"
          // In the rail it lies unseen over the mark, which a press on it hits. Not
          // quite clear, or a screen reader would skip it.
          style={[
            { end: collapsed ? 2 : -4, opacity: collapsed ? 0.02 : 1 },
            move(['end', 'opacity']),
          ]}
        >
          {action}
        </AnimatedView>
      ) : null}
    </View>
  );
}

export interface SidebarTriggerProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * In the sidebar, collapses it to its rail and back, or closes the drawer; in the
 * page beside it, opens the drawer or brings the sidebar back.
 */
export function SidebarTrigger({ className, onPress, ...props }: SidebarTriggerProps) {
  const sidebar = useContext(SidebarContext);
  const layout = useContext(LayoutContext);
  if (!sidebar && !layout) throw new Error('SidebarTrigger must be inside a SidebarLayout');
  const reduced = useReducedMotion();
  const color = useColor('text-muted');
  const { pressed, hovered, handlers } = usePressState(props);
  const drawer = layout?.drawer ?? false;
  const expanded = drawer
    ? (layout?.open ?? false)
    : sidebar
      ? sidebar.mode === 'expanded'
      : (layout?.handle?.expanded ?? true);
  const menu = drawer && !sidebar;

  return (
    <AnimatedPressable
      role="button"
      aria-label={menu ? 'Open sidebar' : 'Toggle sidebar'}
      hitSlop={6}
      {...props}
      {...handlers}
      accessibilityState={{ expanded }}
      onPress={(event) => {
        onPress?.(event);
        if (drawer) layout?.setOpen(!layout.open);
        else if (sidebar) sidebar.setMode(sidebar.mode === 'expanded' ? 'rail' : 'expanded');
        else layout?.handle?.toggle();
      }}
      className={cn(
        'size-8 items-center justify-center overflow-hidden rounded-control',
        className,
      )}
    >
      <Wash shown={pressed || hovered} pressed={pressed} className="bg-surface-hover" />
      {menu ? (
        <Menu size={20} color={color} />
      ) : (
        <AnimatedView
          style={[
            // In a drawer it only closes, so it points one way.
            {
              transform: [
                { rotate: (drawer || expanded) !== I18nManager.isRTL ? '0deg' : '180deg' },
              ],
            },
            moveTransition(['transform'], 'base', reduced),
          ]}
        >
          <ChevronLeft size={18} color={color} />
        </AnimatedView>
      )}
    </AnimatedPressable>
  );
}

export interface SidebarSearchProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  /** An 18px icon. @default a magnifier */
  icon?: ReactNode;
  /** What it says, also to a screen reader in the rail. @default 'Search' */
  children?: string;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A pill that opens search. */
export function SidebarSearch({
  className,
  icon = <Search />,
  children = 'Search',
  onPress,
  ...props
}: SidebarSearchProps) {
  const { collapsed, compact } = useSidebarContext('SidebarSearch');
  const layout = useContext(LayoutContext);
  const reduced = useReducedMotion();
  const color = useColor('text-muted');
  const { pressed, hovered, handlers } = usePressState(props);

  return (
    <AnimatedPressable
      role="button"
      aria-label={children}
      {...props}
      {...handlers}
      onPress={(event) => {
        if (layout?.drawer) layout.setOpen(false);
        onPress?.(event);
      }}
      className={cn(
        'h-11 shrink-0 flex-row items-center overflow-hidden rounded-control',
        pressed || hovered ? 'bg-row-hover' : 'bg-surface-inset',
        className,
      )}
      style={[
        { paddingStart: collapsed ? 13 : 16 },
        {
          ...reshape(['paddingStart'], ['backgroundColor'], reduced),
        },
        props.style,
      ]}
    >
      <View aria-hidden style={{ width: 18, height: 18 }}>
        {renderIcon(icon, { size: 18, color })}
      </View>
      <AnimatedView
        className="min-w-0 flex-1 overflow-hidden"
        style={[
          { marginStart: compact ? 8 : 10, opacity: collapsed ? 0 : 1 },
          reshape(['marginStart'], ['opacity'], reduced),
        ]}
      >
        <RailText className={cn('text-text-muted', compact ? 'text-body-sm' : 'text-body-md')}>
          {children}
        </RailText>
      </AnimatedView>
    </AnimatedPressable>
  );
}

export interface SidebarNavProps extends Omit<ViewProps, 'children'> {
  className?: string;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
}

/**
 * Holds the groups, and the pill that slides to the active item. It scrolls when
 * they do not fit, and the header and account stay.
 */
export function SidebarNav({ className, children, style, ...props }: SidebarNavProps) {
  const { value } = useSidebarContext('SidebarNav');
  const [standing, setStanding] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const drawer = useContext(LayoutContext)?.drawer ?? false;
  // A choice in a drawer also closes it. A pill that slid while the drawer left
  // would pull against that motion, so there the fills cross-fade in place.
  const still = reduced || drawer;
  const { place, style: pill, to } = useTravel(standing ?? (value || null), row, still);

  const [nav] = useState(() => ({
    standIn: (key: string) => {
      setStanding(key);
      return () => setStanding((now) => (now === key ? null : now));
    },
  }));

  return (
    <NavContext value={{ ...nav, place, awaited: to, still }}>
      <ScrollView
        role="navigation"
        aria-label="Main"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        {...props}
        className={className}
        style={style}
      >
        <View>
          <Indicator testID="sidebar-pill" style={pill} className="rounded-control bg-accent" />
          <OffsetContext value={0}>
            <Entries>{children}</Entries>
          </OffsetContext>
        </View>
      </ScrollView>
    </NavContext>
  );
}

export interface SidebarGroupProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** An overline above the items. In the rail it folds away, unless there is a `mark`. */
  label?: ReactNode;
  /** A few letters or a small icon in place of `label` in the rail, such as `WEB`. */
  mark?: ReactNode;
  /**
   * Buttons at the end of the header, such as a `SidebarAction`. They leave with
   * it in the rail.
   */
  action?: ReactNode;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A list of SidebarItems. Items added or removed later grow in and fold away. */
export function SidebarGroup({
  label,
  mark,
  action,
  className,
  children,
  ...props
}: SidebarGroupProps) {
  const { collapsed, compact, docked } = useSidebarContext('SidebarGroup');
  const railMark =
    mark ?? (docked ? <View className="h-0.5 w-5 rounded-full bg-neutral-soft" /> : null);
  const reduced = useReducedMotion();
  const acts = present(action);
  const titled = Boolean(label) || acts;
  const [trailing, setTrailing] = useState(acts ? Children.count(action) * 32 : 0);
  // As tall as a row where there is something to press.
  const height = acts ? row : compact ? 20 : 24;
  const overline = cn(
    'text-overline-sm uppercase',
    docked ? 'text-text-muted' : 'text-text-subtle',
  );

  return (
    <AnimatedView
      {...props}
      className={className}
      style={[
        { paddingBottom: sizes[compact ? 'compact' : 'default'].groupGap },
        moveTransition(['paddingBottom'], 'base', reduced),
        props.style,
      ]}
    >
      <Fold open={titled && (!collapsed || Boolean(railMark))}>
        <AnimatedView
          className={acts ? 'justify-center' : 'justify-start'}
          style={[{ height }, moveTransition(['height'], 'base', reduced)]}
        >
          <AnimatedView
            accessibilityElementsHidden={collapsed}
            importantForAccessibility={collapsed ? 'no-hide-descendants' : 'auto'}
            style={[
              {
                paddingStart: compact ? 10 : 16,
                paddingEnd: acts ? trailing + 8 : 0,
                opacity: collapsed ? 0 : 1,
              },
              reshape(['paddingStart'], ['opacity'], reduced),
            ]}
          >
            <AnimatedText
              maxFontSizeMultiplier={maxScale}
              numberOfLines={1}
              ellipsizeMode="clip"
              role="heading"
              className={overline}
              style={[{ includeFontPadding: false }, stateTransition(['color'])]}
            >
              {label}
            </AnimatedText>
          </AnimatedView>
          {railMark ? (
            <AnimatedView
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              className={cn(
                'absolute start-0 top-0 w-11 items-center',
                acts && 'bottom-0 justify-center',
              )}
              style={[{ opacity: collapsed ? 1 : 0 }, moveTransition(['opacity'], 'base', false)]}
            >
              {typeof railMark === 'string' ? (
                <AnimatedText maxFontSizeMultiplier={maxScale} className={overline}>
                  {railMark}
                </AnimatedText>
              ) : (
                railMark
              )}
            </AnimatedView>
          ) : null}
          <SidebarActions hidden={collapsed} end={6} onWidth={setTrailing}>
            {action}
          </SidebarActions>
        </AnimatedView>
      </Fold>
      <Entries>{children}</Entries>
    </AnimatedView>
  );
}

/** The first letters of the first two words, or of the only one. */
function initials(label: ReactNode) {
  if (typeof label !== 'string') return '';
  const [first = '', second] = label.trim().split(/\s+/);
  return (
    second
      ? `${Array.from(first)[0]}${Array.from(second)[0]}`
      : Array.from(first).slice(0, 2).join('')
  ).toUpperCase();
}

export interface SidebarItemProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  /**
   * A 20px icon, or a mark of up to three letters, such as `"IOS"`. It is all a
   * rail shows; without one, the rail shows the initials of the label.
   */
  icon?: ReactNode;
  /** A badge after the label. The rail hides it. */
  badge?: ReactNode;
  /**
   * Buttons at the end of the row, beside its own press and not inside it, such
   * as a `SidebarAction` that opens a menu. The rail shows none.
   */
  action?: ReactNode;
  /**
   * An address or a deep link: the item is a link, and a press opens it with
   * `Linking`. With a router, go there in `onPress` and call its
   * `event.preventDefault()`.
   */
  href?: string;
  /** Matches the Sidebar's `value`. @default `href`, else the label */
  value?: string;
  disabled?: boolean;
  /**
   * SidebarItems nested under this one, which a press shows and hides. With
   * `href` the item stays a link, and a button beside it opens them.
   */
  items?: ReactNode;
  /** Whether the nested items are shown, when controlled. */
  open?: boolean;
  /** Starts with the nested items shown, when uncontrolled. @default false */
  defaultOpen?: boolean;
  /** Called when the item asks to show or hide its nested items. */
  onOpenChange?: (open: boolean) => void;
  /**
   * The name of the button beside a link with nested items.
   * @default `Toggle ${label}`
   */
  toggleLabel?: string;
  children?: ReactNode;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/** A place to go. With `items` it is a branch, which opens and closes. */
export function SidebarItem({
  className,
  icon,
  badge,
  action,
  href,
  value,
  disabled = false,
  items,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  toggleLabel,
  onPress,
  children,
  ...props
}: SidebarItemProps) {
  const sidebar = useSidebarContext('SidebarItem');
  const nav = useContext(NavContext);
  const parent = useContext(BranchContext);
  const offset = useContext(OffsetContext);
  const reduced = useReducedMotion();
  const id = useId();
  const key = value ?? href ?? (typeof children === 'string' ? children : id);
  const active = sidebar.value === key;
  const depth = parent?.depth ?? 0;
  const visible = parent?.visible ?? true;

  const branch = Boolean(items);
  // A link keeps leading somewhere, so the nested items get a button of their own.
  const ownToggle = branch && href !== undefined;
  const rowToggle = branch && !ownToggle;
  // The floating rail shows no nested items; a docked one keeps them.
  const tucked = sidebar.collapsed && !sidebar.docked;
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const shown = branch && open && !tucked;

  // How many nested items hold the current page, at any depth.
  const [marks, setMarks] = useState(0);
  const holds = branch && marks > 0;
  // With the current page out of sight, this row stands for it.
  const filled = active || (holds && !shown);
  const current = active || holds;
  const markParent = parent?.mark;
  useLayoutEffect(() => {
    if (current) return markParent?.();
  }, [current, markParent]);
  const [mark] = useState(() => () => {
    setMarks((count) => count + 1);
    return () => setMarks((count) => count - 1);
  });

  const place = useRef(nav?.place);
  const standIn = nav?.standIn;
  useLayoutEffect(() => {
    place.current = nav?.place;
  });
  useLayoutEffect(() => {
    if (visible && offset !== undefined) place.current?.(key, offset);
  }, [visible, offset, key]);
  const stands = visible && filled && !active;
  useLayoutEffect(() => {
    if (stands) return standIn?.(key);
  }, [stands, standIn, key]);

  const size = sizes[sidebar.compact ? 'compact' : 'default'];
  const rail = sidebar.collapsed;
  // Nested items without an icon have no box for one, except in a docked rail.
  const boxed = depth === 0 || Boolean(icon) || (sidebar.docked && rail);
  const paint = filled && nav?.awaited !== key;
  const ink = (properties: string[]) =>
    filled && !paint ? arrival(properties) : stateTransition(properties);
  const tone = filled ? 'on-accent' : disabled ? 'disabled-text' : 'text-muted';
  const textColor = filled ? 'text-on-accent' : disabled ? 'text-disabled-text' : 'text-text-muted';
  const chevron = useColor(tone);
  // What lies at the end of the row, for the label to keep clear of. The size of
  // the buttons is a good guess until it is measured.
  const [trailing, setTrailing] = useState(
    ((present(action) ? Children.count(action) : 0) + (ownToggle ? 1 : 0)) * 32,
  );
  // They stay once there were some, to have somewhere to fade out of.
  const [acted, setActed] = useState(trailing > 0);
  if (!acted && (present(action) || ownToggle)) setActed(true);
  const { pressed, hovered, handlers } = usePressState(props);
  const touched = (pressed || hovered) && !disabled && !filled;
  const move = (names: string[]) => moveTransition(names, 'base', reduced);
  const letters = typeof icon === 'string' ? icon : icon ? null : initials(children);

  const item = (
    <AnimatedPressable
      role={href === undefined ? 'button' : 'link'}
      // Without it the mark would be read as part of the name.
      aria-label={typeof children === 'string' && (rail || !badge) ? children : undefined}
      {...props}
      {...handlers}
      disabled={disabled}
      accessibilityState={{
        selected: filled,
        disabled,
        ...(rowToggle && { expanded: shown }),
      }}
      onPress={(event) => {
        onPress?.(event);
        if (!rowToggle) {
          sidebar.select(key);
          if (href !== undefined && !event?.defaultPrevented) void Linking.openURL(href);
          return;
        }
        // Opening its items opens the rail.
        if (tucked) sidebar.setCollapsed(false);
        if (tucked && open) return;
        setOpen(!open);
      }}
      className={cn('h-11 flex-row items-center overflow-hidden rounded-control', className)}
      style={[
        {
          paddingStart: rail ? (row - size.icon) / 2 : size.pad + depth * size.indent,
          paddingEnd: rail ? 0 : size.end,
        },
        move(['paddingStart', 'paddingEnd']),
        props.style,
      ]}
    >
      <Wash shown={touched} pressed={pressed} className="bg-surface-hover" />
      {/* At once, as the pill hands over, unless there is none to do it. */}
      <Wash shown={paint} instant={!nav?.still} className="bg-accent" />
      {!rail &&
        Array.from({ length: depth }, (_, level) => (
          // The soft indent guides, under the middle of the icons above.
          <View
            key={level}
            aria-hidden
            pointerEvents="none"
            className={cn('absolute w-0.5 rounded-full bg-neutral-soft', filled && 'opacity-0')}
            style={{
              start: size.pad + size.icon / 2 - 1 + level * size.indent,
              top: 8,
              bottom: 8,
            }}
          />
        ))}
      {boxed ? (
        <AnimatedView
          aria-hidden
          style={[{ width: size.icon, height: size.icon }, move(['width', 'height'])]}
          className="items-center justify-center"
        >
          {letters === null ? (
            // Drawn at one size and scaled, so that a change of density is a move too.
            <AnimatedView
              style={[
                { transform: [{ scale: size.icon / sizes.default.icon }] },
                move(['transform']),
              ]}
            >
              <InkIcon
                icon={icon}
                size={sizes.default.icon}
                color={disabled ? 'disabled-text' : 'text-muted'}
                activeColor="on-accent"
                active={filled}
                transition={ink(['opacity'])}
              />
            </AnimatedView>
          ) : (
            <AnimatedText
              maxFontSizeMultiplier={maxScale}
              numberOfLines={1}
              accessibilityElementsHidden
              importantForAccessibility="no"
              className={cn('text-label-xs', textColor)}
              style={[
                { includeFontPadding: false, fontSize: 10 },
                // Initials stand in for the label, so only the rail shows them.
                { opacity: typeof icon === 'string' || rail ? 1 : 0 },
                ink(['color', 'opacity']),
              ]}
            >
              {letters}
            </AnimatedText>
          )}
        </AnimatedView>
      ) : null}
      <AnimatedView
        className="min-h-6 min-w-0 flex-1 flex-row items-center overflow-hidden"
        style={[
          { marginStart: boxed ? size.gap : 0, opacity: rail ? 0 : 1 },
          reshape(['marginStart'], ['opacity'], reduced),
        ]}
      >
        <AnimatedText
          maxFontSizeMultiplier={maxScale}
          numberOfLines={1}
          ellipsizeMode="clip"
          className={cn('flex-1', sidebar.compact ? 'text-label-sm' : 'text-label-md', textColor)}
          style={[{ includeFontPadding: false }, ink(['color'])]}
        >
          {children}
        </AnimatedText>
        {badge ? (
          <AnimatedView {...fade()} className="ms-3 shrink-0">
            {badge}
          </AnimatedView>
        ) : null}
        <AnimatedView style={[{ width: rail ? 0 : trailing }, move(['width'])]} />
        {rowToggle ? (
          <View aria-hidden className="ms-2 size-6 items-center justify-center">
            <Chevron open={shown} color={chevron} />
          </View>
        ) : null}
      </AnimatedView>
    </AnimatedPressable>
  );

  const actions = Children.toArray(action);
  if (ownToggle) {
    actions.push(
      <SidebarAction
        key="toggle"
        aria-label={
          toggleLabel ?? (typeof children === 'string' ? `Toggle ${children}` : 'Toggle section')
        }
        accessibilityState={{ expanded: shown, disabled }}
        disabled={disabled}
        onPress={() => setOpen(!open)}
      >
        <Chevron open={shown} />
      </SidebarAction>,
    );
  }
  const line = (
    // The room between rows is part of each, so that it folds away with it.
    <AnimatedView style={[{ paddingBottom: sidebar.compact ? 2 : 4 }, move(['paddingBottom'])]}>
      {item}
      {acted ? (
        <RowContext value={{ filled, ink: ink(['opacity']) }}>
          <SidebarActions
            hidden={rail}
            // Before the chevron of a row that opens by itself.
            end={rowToggle ? size.end + 24 : 6}
            onWidth={setTrailing}
          >
            {actions}
          </SidebarActions>
        </RowContext>
      ) : null}
    </AnimatedView>
  );
  if (!branch) return line;

  return (
    <View>
      {line}
      <Fold open={shown}>
        <BranchContext value={{ depth: depth + 1, mark, visible: visible && shown }}>
          <Entries>{items}</Entries>
        </BranchContext>
      </Fold>
    </View>
  );
}

/** Points along the reading direction while closed, and down while open. */
function Chevron({ open, color }: { open: boolean; color?: string; size?: number }) {
  const reduced = useReducedMotion();
  return (
    <AnimatedView
      style={[
        { transform: [{ rotate: open ? '0deg' : I18nManager.isRTL ? '90deg' : '-90deg' }] },
        moveTransition(['transform'], 'base', reduced),
      ]}
    >
      <ChevronDown size={14} color={color} />
    </AnimatedView>
  );
}

export interface SidebarAccountProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** A 40px avatar. */
  avatar: ReactNode;
  /** Who is signed in. */
  name: ReactNode;
  /** A second line under the name. */
  description?: ReactNode;
  /** A 32px icon button, such as sign out. The rail hides it. */
  action?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

export function SidebarAccount({
  avatar,
  name,
  description,
  action,
  className,
  style,
  ...props
}: SidebarAccountProps) {
  const { collapsed, docked } = useSidebarContext('SidebarAccount');
  const reduced = useReducedMotion();
  const card = !collapsed && !docked;
  const move = (names: string[]) => moveTransition(names, 'base', reduced);

  return (
    <AnimatedView
      {...props}
      className={cn('mt-auto shrink-0 flex-row items-center overflow-hidden rounded-lg', className)}
      style={[
        { height: card ? 64 : 44, paddingStart: card ? 12 : 2, paddingEnd: card ? 8 : 0 },
        move(['height', 'paddingStart', 'paddingEnd']),
        style,
      ]}
    >
      <Wash shown={card} className="bg-surface-inset" />
      <View className="shrink-0">{avatar}</View>
      <AnimatedView
        className="min-w-0 flex-1 gap-0.5 overflow-hidden"
        accessibilityElementsHidden={collapsed}
        importantForAccessibility={collapsed ? 'no-hide-descendants' : 'auto'}
        style={[
          { marginStart: collapsed ? 0 : 12, opacity: collapsed ? 0 : 1 },
          reshape(['marginStart'], ['opacity'], reduced),
        ]}
      >
        <RailText className="text-body-sm-semibold text-text">{name}</RailText>
        {description ? (
          <RailText className="text-body-xs text-text-muted">{description}</RailText>
        ) : null}
      </AnimatedView>
      {action ? (
        <AnimatedView
          className="shrink-0"
          pointerEvents={collapsed ? 'none' : 'auto'}
          accessibilityElementsHidden={collapsed}
          importantForAccessibility={collapsed ? 'no-hide-descendants' : 'auto'}
          style={[{ opacity: collapsed ? 0 : 1 }, move(['opacity'])]}
        >
          {action}
        </AnimatedView>
      ) : null}
    </AnimatedView>
  );
}

export { useSidebar, type SidebarMode } from './sidebar-context';
