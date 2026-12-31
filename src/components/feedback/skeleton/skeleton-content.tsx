import type { ComponentRef, Ref } from 'react';
import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { useAnnouncement } from '../../../lib/use-announcement';
import { Crossfade } from '../shared/crossfade';

export interface SkeletonContentProps extends Omit<ViewProps, 'children'> {
  /** Shows `skeleton` while true and the children once false. */
  loading: boolean;
  /** Skeletons laid out like the content. Hidden from screen readers. */
  skeleton: ReactNode;
  /** The content. Not rendered while `loading`. */
  children?: ReactNode;
  /**
   * What a screen reader hears when loading starts. Pass `null` when something
   * else says it, such as on all but one of several areas that load together.
   * @default 'Loading'
   */
  loadingLabel?: string | null;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * Cross-fades from skeletons to the content in the same spot, and back. Where the
 * two differ in height, the box eases to the new one.
 */
export function SkeletonContent({
  loading,
  skeleton,
  children,
  loadingLabel = 'Loading',
  ...props
}: SkeletonContentProps) {
  useAnnouncement(loading, loadingLabel ?? undefined);

  return (
    <View {...props}>
      <Crossfade swapKey={loading ? 'skeleton' : 'content'}>
        {loading ? (
          <View
            accessible={loadingLabel !== null}
            accessibilityRole="progressbar"
            accessibilityLabel={loadingLabel ?? undefined}
            accessibilityState={{ busy: true }}
            aria-busy
          >
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              {skeleton}
            </View>
          </View>
        ) : (
          children
        )}
      </Crossfade>
    </View>
  );
}
