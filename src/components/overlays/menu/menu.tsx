import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import {
  createContext,
  useContext,
  useMemo,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { Linking, useWindowDimensions, View, type ViewProps } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { BottomPanel } from '../../../lib/bottom-panel';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { moveTransition, stateTransition } from '../../../lib/motion';
import { readText } from '../../../lib/plain-text';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useColor } from '../../../theme/use-theme';
import { Crossfade, textKey } from '../../feedback/shared/crossfade';
import { Text } from '../../typography/text';
import { Floating } from '../popover/floating';
import type { Align, Placement } from '../popover/place';
import { afterClose } from '../shared/after-close';
import { MenuRow, type MenuItemVariant, type MenuRowProps } from '../shared/menu-row';
import { createDisclosure, Toggle, useDisclosure, type TriggerProps } from '../shared/toggle';

export type { MenuItemVariant };

const { Context: MenuContext, useParts: useMenu } = createDisclosure('Menu');

/** How an item closes the menu it is in. */
const CloseContext = createContext<(then?: () => void) => void>((then) => then?.());

export interface MenuProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/** A list of actions: from the bottom edge on a phone, by its trigger on a tablet. */
export function Menu({ open, defaultOpen = false, onOpenChange, children }: MenuProps) {
  const state = useDisclosure(open, defaultOpen, onOpenChange);
  return <MenuContext value={state}>{children}</MenuContext>;
}

/** Opens the menu. Pass the button as `render`. */
export function MenuTrigger(props: TriggerProps) {
  return <Toggle {...props} state={useMenu('MenuTrigger')} to />;
}

interface SubmenuState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const SubmenuContext = createContext<SubmenuState | null>(null);

export interface MenuSubmenuProps {
  open?: boolean;
  /** @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/**
 * A menu inside a menu: a `MenuSubmenuTrigger` and its `MenuContent`. There is no
 * room beside a menu on a touch screen, so its items open in place, under the
 * trigger.
 */
export function MenuSubmenu({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  children,
}: MenuSubmenuProps) {
  const [open, setOpen] = useControllableState(openProp, defaultOpen, onOpenChange);
  const state = useMemo(() => ({ open, setOpen }), [open, setOpen]);
  return <SubmenuContext value={state}>{children}</SubmenuContext>;
}

export interface MenuContentProps extends Omit<ViewProps, 'children'> {
  /** Classes of the popup, or of the content of the sheet. */
  className?: string;
  /** Where it opens on a wide screen. @default 'bottom' */
  placement?: Placement;
  /** @default 'start' */
  align?: Align;
  /** Gap to the trigger on a wide screen. @default 8 */
  sideOffset?: number;
  /** Shift along the trigger's edge. @default 0 */
  alignOffset?: number;
  /**
   * What the menu stands by on a wide screen, where that is not the trigger.
   * @default the trigger
   */
  anchor?: RefObject<ComponentRef<typeof View> | null>;
  /**
   * On a screen narrower than 640px, a sheet from the bottom edge over a dimmed
   * page, instead of a menu by the trigger.
   * @default true
   */
  sheetOnPhones?: boolean;
  children?: ReactNode;
}

/** The popup of a `Menu`, or the items of a `MenuSubmenu`. */
export function MenuContent(props: MenuContentProps) {
  const submenu = useContext(SubmenuContext);
  return submenu ? <SubmenuItems {...props} submenu={submenu} /> : <MenuPopup {...props} />;
}

function SubmenuItems({
  submenu,
  className,
  children,
  'aria-label': label,
}: MenuContentProps & { submenu: SubmenuState }) {
  return (
    // It closes the gap above it with itself.
    <Collapse open={submenu.open} gap={4}>
      <SubmenuContext value={null}>
        <View role="menu" aria-label={label} className={cn('gap-1 ps-6', className)}>
          {children}
        </View>
      </SubmenuContext>
    </Collapse>
  );
}

function MenuPopup({
  className,
  placement = 'bottom',
  align = 'start',
  sideOffset = 8,
  alignOffset,
  anchor,
  sheetOnPhones = true,
  children,
  'aria-label': label,
  ...props
}: MenuContentProps) {
  const menu = useMenu('MenuContent');
  const { width } = useWindowDimensions();
  const sheet = sheetOnPhones && width < 640;
  const { setOpen } = menu;
  const close = useMemo(
    () => (then?: () => void) => {
      setOpen(false);
      afterClose(!sheet, then);
    },
    [setOpen, sheet],
  );

  const items = (
    <MenuContext value={menu}>
      <CloseContext value={close}>
        <View {...props} role="menu" aria-label={label} className={cn('gap-1', className)}>
          {children}
        </View>
      </CloseContext>
    </MenuContext>
  );

  if (sheet) {
    return (
      <BottomPanel open={menu.open} onOpenChange={setOpen} contentClassName="px-2">
        {items}
      </BottomPanel>
    );
  }

  return (
    <Floating
      open={menu.open}
      onClose={() => setOpen(false)}
      anchor={anchor ?? menu.anchorRef}
      placement={placement}
      align={align}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      width={248}
      contentClassName="p-surface"
    >
      {items}
    </Floating>
  );
}

type RowProps = Pick<
  MenuRowProps,
  | 'icon'
  | 'shortcut'
  | 'unavailable'
  | 'disabled'
  | 'aria-label'
  | 'testID'
  | 'className'
  | 'style'
  | 'children'
>;

export interface MenuItemProps extends RowProps {
  /** @default 'default' */
  variant?: MenuItemVariant;
  /**
   * Runs as the item is chosen. On a wide screen, once the menu has closed, so
   * that it can open a dialog.
   */
  onPress?: () => void;
  /** Whether choosing it closes the menu. @default true */
  closeOnClick?: boolean;
}

/** An action. It closes the menu unless `closeOnClick` is false. */
export function MenuItem({ onPress, closeOnClick = true, ...props }: MenuItemProps) {
  const close = useContext(CloseContext);
  return (
    <MenuRow
      {...props}
      onPress={() => {
        if (closeOnClick) close(onPress);
        else onPress?.();
      }}
    />
  );
}

export interface MenuLinkItemProps extends RowProps {
  /** Where it leads: a web address or a deep link. */
  href: string;
  /** Runs before the address is opened. */
  onPress?: () => void;
  /** @default true */
  closeOnClick?: boolean;
}

/** A menu item that is a link. */
export function MenuLinkItem({ href, onPress, closeOnClick = true, ...props }: MenuLinkItemProps) {
  const close = useContext(CloseContext);
  const follow = () => {
    onPress?.();
    void Linking.openURL(href);
  };
  return (
    <MenuRow
      {...props}
      role="link"
      onPress={() => {
        if (closeOnClick) close(follow);
        else follow();
      }}
    />
  );
}

/** The check of a selected item. Its space is kept while unchecked. */
function CheckMark({ shown }: { shown: boolean }) {
  const color = useColor('accent');
  const reduced = useReducedMotion();
  return (
    <AnimatedView
      aria-hidden
      className="size-4"
      style={[
        { opacity: shown ? 1 : 0, transform: [{ scale: shown || reduced ? 1 : 0.6 }] },
        stateTransition(['opacity', 'transform']),
      ]}
    >
      <Check size={16} color={color} />
    </AnimatedView>
  );
}

export interface MenuCheckboxItemProps extends RowProps {
  checked?: boolean;
  /** @default false */
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** @default false */
  closeOnClick?: boolean;
}

/** An item that is switched on and off. */
export function MenuCheckboxItem({
  checked: checkedProp,
  defaultChecked = false,
  onCheckedChange,
  closeOnClick = false,
  ...props
}: MenuCheckboxItemProps) {
  const close = useContext(CloseContext);
  const [checked, setChecked] = useControllableState(checkedProp, defaultChecked, onCheckedChange);
  return (
    <MenuRow
      {...props}
      role="checkbox"
      state={{ checked }}
      trailing={<CheckMark shown={checked} />}
      onPress={() => {
        setChecked(!checked);
        if (closeOnClick) close();
      }}
    />
  );
}

interface RadioState {
  value: string | null;
  setValue: (value: string) => void;
  disabled: boolean;
}

const RadioContext = createContext<RadioState | null>(null);

export interface MenuRadioGroupProps extends Omit<ViewProps, 'children'> {
  className?: string;
  value?: string | null;
  /** @default null */
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** @default false */
  disabled?: boolean;
  children?: ReactNode;
}

/**
 * Holds which `MenuRadioItem` is selected. Name it with `aria-label` when its
 * items do not say what they choose.
 */
export function MenuRadioGroup({
  className,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  disabled = false,
  children,
  ...props
}: MenuRadioGroupProps) {
  const [value, setValue] = useControllableState<string | null>(
    valueProp,
    defaultValue,
    onValueChange as ((next: string | null) => void) | undefined,
  );
  return (
    <RadioContext value={{ value, setValue, disabled }}>
      <View {...props} role="radiogroup" className={cn('gap-1', className)}>
        {children}
      </View>
    </RadioContext>
  );
}

export interface MenuRadioItemProps extends RowProps {
  value: string;
  /** @default false */
  closeOnClick?: boolean;
}

/** One of several choices; the chosen one has the check. */
export function MenuRadioItem({
  value,
  closeOnClick = false,
  disabled,
  ...props
}: MenuRadioItemProps) {
  const close = useContext(CloseContext);
  const group = useContext(RadioContext);
  if (!group) throw new Error('MenuRadioItem must be inside a MenuRadioGroup');
  const checked = group.value === value;
  return (
    <MenuRow
      {...props}
      role="radio"
      state={{ checked }}
      disabled={disabled || group.disabled}
      trailing={<CheckMark shown={checked} />}
      onPress={() => {
        group.setValue(value);
        if (closeOnClick) close();
      }}
    />
  );
}

export type MenuSubmenuTriggerProps = Omit<RowProps, 'shortcut'> & { shortcut?: ReactNode };

/** The item that opens a submenu. */
export function MenuSubmenuTrigger(props: MenuSubmenuTriggerProps) {
  const submenu = useContext(SubmenuContext);
  if (!submenu) throw new Error('MenuSubmenuTrigger must be inside a MenuSubmenu');
  const color = useColor('text-muted');
  const reduced = useReducedMotion();
  return (
    <MenuRow
      {...props}
      state={{ expanded: submenu.open }}
      trailing={
        <AnimatedView
          aria-hidden
          style={[
            { transform: [{ rotate: submenu.open ? '90deg' : '0deg' }] },
            moveTransition(['transform'], 'base', reduced),
          ]}
        >
          <ChevronRight size={16} color={color} />
        </AnimatedView>
      }
      onPress={() => submenu.setOpen(!submenu.open)}
    />
  );
}

export interface MenuGroupProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** The heading over the items, which also names the group. */
  label?: ReactNode;
  /** A quiet line under the items, such as what they act on. */
  footnote?: ReactNode;
  children?: ReactNode;
}

/**
 * Items that belong together, under a heading. Without `label`, name it with
 * `aria-label`.
 */
export function MenuGroup({
  className,
  label,
  footnote,
  children,
  'aria-label': ariaLabel,
  ...props
}: MenuGroupProps) {
  return (
    <View
      {...props}
      role="group"
      aria-label={ariaLabel ?? readText(label)}
      className={cn('gap-1', className)}
    >
      {present(label) ? (
        <Text
          size="xs"
          weight="semibold"
          tone="muted"
          accessibilityRole="header"
          className="px-3.5 pt-3 pb-1"
        >
          {label}
        </Text>
      ) : null}
      {children}
      <Collapse open={present(footnote)} gap={4}>
        <Crossfade swapKey={textKey(footnote)}>
          <Text size="xs" tone="muted" className="px-3.5 py-1">
            {footnote}
          </Text>
        </Crossfade>
      </Collapse>
    </View>
  );
}

export interface MenuSeparatorProps extends ViewProps {
  className?: string;
}

/** A line between groups of items. */
export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  return <View {...props} aria-hidden className={cn('mx-3.5 my-1 h-px bg-divider', className)} />;
}

export interface MenuHeaderProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** An avatar. */
  avatar?: ReactNode;
  /** Who it is. */
  title: ReactNode;
  /** A second line, such as an email address. */
  description?: ReactNode;
}

/** Who the menu belongs to, above its items. */
export function MenuHeader({ className, avatar, title, description, ...props }: MenuHeaderProps) {
  return (
    <View {...props} className={cn('flex-row items-center gap-2.5 p-2.5', className)}>
      {avatar}
      <View className="min-w-0 flex-1 gap-0.5">
        <Text size="md" weight="semibold" numberOfLines={1}>
          {title}
        </Text>
        {present(description) ? (
          <Text size="xs" tone="muted" numberOfLines={1}>
            {description}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
