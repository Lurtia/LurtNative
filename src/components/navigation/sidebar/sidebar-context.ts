import { createContext, useContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

/** Always shown, icons only, or out of the way. */
export type SidebarMode = 'expanded' | 'rail' | 'hidden';

/** What a Sidebar tells its layout, so that a trigger outside it can work it. */
export interface SidebarHandle {
  expanded: boolean;
  toggle: () => void;
}

export interface LayoutState {
  /** The sidebar comes over the page, as on a phone. */
  drawer: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  /** How far the drawer is out, from 0 to 1. */
  progress: SharedValue<number>;
  drawerWidth: number;
  safeArea: boolean;
  handle: SidebarHandle | null;
  register: (handle: SidebarHandle | null) => void;
}

export const LayoutContext = createContext<LayoutState | null>(null);

export interface SidebarState {
  mode: SidebarMode;
  setMode: (mode: SidebarMode) => void;
  /** Laid out as a rail. */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  compact: boolean;
  docked: boolean;
  value: string | undefined;
  select: (value: string) => void;
}

export const SidebarContext = createContext<SidebarState | null>(null);

export function useSidebarContext(part: string) {
  const sidebar = useContext(SidebarContext);
  if (!sidebar) throw new Error(`${part} must be inside a Sidebar`);
  return sidebar;
}

/**
 * The mode of the surrounding Sidebar and, in a SidebarLayout on a phone,
 * whether its drawer is open, with a way to change each.
 */
export function useSidebar() {
  const sidebar = useContext(SidebarContext);
  const layout = useContext(LayoutContext);
  if (!sidebar && !layout) throw new Error('useSidebar must be used inside a Sidebar');
  return {
    mode: sidebar?.mode ?? (layout?.handle?.expanded === false ? 'rail' : 'expanded'),
    collapsed: sidebar?.collapsed ?? layout?.handle?.expanded === false,
    setMode: sidebar?.setMode,
    setCollapsed: sidebar?.setCollapsed,
    drawer: layout?.drawer ?? false,
    open: layout?.open ?? false,
    setOpen: layout?.setOpen ?? (() => {}),
  };
}
