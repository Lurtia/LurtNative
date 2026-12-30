import { cloneElement, useEffect, useRef, useState, type ReactElement } from 'react';
import { AccessibilityInfo, RefreshControl, type RefreshControlProps } from 'react-native';

import { useColor } from '../../../theme/use-theme';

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
  /** A `ScrollView`, `FlatList` or `SectionList`: what takes a `refreshControl`. */
  children: ReactElement<{ refreshControl?: ReactElement<RefreshControlProps> }>;
}

// Shorter than this, the indicator would only flash.
const shortest = 600;

/**
 * Pull down to load again, with the indicator of the platform in the colours of
 * the theme.
 */
export function PullToRefresh({
  onRefresh,
  refreshing: refreshingProp,
  disabled = false,
  label = 'Refreshing',
  doneLabel = 'Updated',
  children,
}: PullToRefreshProps) {
  const accent = useColor('accent');
  const surface = useColor('surface-raised');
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

  return cloneElement(children, {
    refreshControl: (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={refresh}
        enabled={!disabled}
        tintColor={accent}
        colors={[accent]}
        progressBackgroundColor={surface}
      />
    ),
  });
}
