import { useCallback, type ReactElement, type Ref, type RefObject } from 'react';
import { StyleSheet, View, type RefreshControlProps, type ScrollViewProps } from 'react-native';
import { useAnimatedRef, useScrollOffset, type SharedValue } from 'react-native-reanimated';

/** What both ways of pulling need of a `ScrollView`, `FlatList` or `SectionList`. */
export type List = ReactElement<
  Pick<ScrollViewProps, 'contentInset' | 'overScrollMode' | 'scrollEventThrottle'> & {
    refreshControl?: ReactElement<RefreshControlProps>;
    ref?: Ref<unknown>;
  }
>;

export interface PullProps {
  refreshing: boolean;
  /** The name of the button that refreshes where a screen reader cannot pull. */
  refreshLabel: string;
  onRefresh: () => void;
  disabled: boolean;
  children: List;
}

function give(ref: Ref<unknown> | undefined, node: unknown) {
  if (typeof ref === 'function') return ref(node);
  if (ref) (ref as RefObject<unknown>).current = node;
}

/**
 * How far a list is scrolled, read beside its own `onScroll`, and the ref that
 * reads it, which also hands the list to the ref of the caller.
 */
export function useList(children: List): {
  offset: SharedValue<number>;
  ref: (node: unknown) => void;
} {
  const list = useAnimatedRef();
  const offset = useScrollOffset(list);
  const theirs = children.props.ref;
  const ref = useCallback(
    (node: unknown) => {
      // Reanimated's Jest mock hands out a plain object.
      if (typeof list === 'function') list(node as Parameters<typeof list>[0]);
      return give(theirs, node);
    },
    [list, theirs],
  );
  return { offset, ref };
}

/** The list, with its indicator over it. It takes the room that the list would. */
export function Frame({
  header,
  indicator,
  children,
}: {
  /** Above the list. */
  header?: ReactElement;
  indicator: ReactElement;
  children: ReactElement;
}) {
  return (
    <View style={styles.frame} collapsable={false}>
      {header}
      {children}
      {/* Clipped here, so that the shadows of the list are not. */}
      <View aria-hidden pointerEvents="none" style={styles.over}>
        {indicator}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // As a `ScrollView` is in its parent.
  frame: { flexGrow: 1, flexShrink: 1 },
  over: { ...StyleSheet.absoluteFill, overflow: 'hidden', alignItems: 'center' },
});
