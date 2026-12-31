import { useEffect, useRef, useState, type ReactElement } from 'react';
import { AccessibilityInfo, Platform, type RefreshControlProps } from 'react-native';

import { GesturePull } from './gesture-pull';
import type { List } from './list';
import { NativePull } from './native-pull';

export interface PullToRefreshProps {
  /**
   * Called when the list is pulled down. While a returned promise is pending the
   * indicator stays.
   */
  onRefresh: () => void | Promise<unknown>;
  /** Whether it is refreshing, when the caller says so. */
  refreshing?: boolean;
  /** @default false */
  disabled?: boolean;
  /** Said to a screen reader as a refresh starts. @default 'Refreshing' */
  label?: string;
  /** Said as it ends. @default 'Updated' */
  doneLabel?: string;
  /**
   * On Android with TalkBack, which cannot pull, the button above the list.
   * @default 'Refresh'
   */
  refreshLabel?: string;
  /** A `ScrollView`, `FlatList` or `SectionList`: what takes a `refreshControl`. */
  children: ReactElement<{ refreshControl?: ReactElement<RefreshControlProps> }>;
}

// Shorter than this, the indicator would only flash.
const shortest = 600;

/**
 * Pull down to load again, with the Spinner of the library as the indicator. On
 * iOS the gesture is that of the platform; on Android it needs the
 * `GestureHandlerRootView` that `LurtProvider` gives.
 */
export function PullToRefresh({
  onRefresh,
  refreshing: refreshingProp,
  disabled = false,
  label = 'Refreshing',
  doneLabel = 'Updated',
  refreshLabel = 'Refresh',
  children,
}: PullToRefreshProps) {
  const [busy, setBusy] = useState(false);
  const refreshing = refreshingProp ?? busy;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const was = useRef(refreshing);
  useEffect(() => {
    if (was.current === refreshing) return;
    was.current = refreshing;
    AccessibilityInfo.announceForAccessibility(refreshing ? label : doneLabel);
  }, [refreshing, label, doneLabel]);

  const refresh = () => {
    if (refreshingProp !== undefined) {
      void onRefresh();
      return;
    }
    setBusy(true);
    const started = Date.now();
    const done = () => {
      setTimeout(
        () => mounted.current && setBusy(false),
        Math.max(0, shortest - (Date.now() - started)),
      );
    };
    // One that fails ends too, and is still reported as unhandled.
    void new Promise((resolve) => resolve(onRefresh())).finally(done);
  };

  const Pull = Platform.OS === 'android' ? GesturePull : NativePull;
  return (
    <Pull
      refreshing={refreshing}
      onRefresh={refresh}
      refreshLabel={refreshLabel}
      disabled={disabled}
    >
      {children as List}
    </Pull>
  );
}
