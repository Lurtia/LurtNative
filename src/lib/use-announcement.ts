import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Says `message` to a screen reader each time it starts to apply. */
export function useAnnouncement(active: boolean, message: string | undefined) {
  useEffect(() => {
    if (active && message) AccessibilityInfo.announceForAccessibility(message);
  }, [active, message]);
}
