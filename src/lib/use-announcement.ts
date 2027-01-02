import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Says `message` to a screen reader each time it starts to apply. */
export function useAnnouncement(active: boolean, message: string | undefined) {
  useEffect(() => {
    if (active && message) AccessibilityInfo.announceForAccessibility(message);
  }, [active, message]);
}

/**
 * What `accessibilityLiveRegion` says on Android, said on iOS, which has no live
 * regions: `message` as it appears or changes. With `onMount` false only changes
 * are news.
 */
export function useLiveRegion(message: string | undefined, onMount = true) {
  const heard = useRef(onMount ? undefined : message);
  useEffect(() => {
    if (message === heard.current) return;
    heard.current = message;
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
