import GripVertical from 'lucide-react-native/icons/grip-vertical';
import { useContext, type ReactNode, type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { stateTransition } from '../../../lib/motion';
import { plainText } from '../../../lib/plain-text';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import { SortableRowContext } from './sortable-context';

export interface SortableItemProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** Tells the item apart and names it in the order. */
  value: string;
  /**
   * What the handle and the announcements call the item.
   * @default the text of the item
   */
  label?: string;
  /** Cannot be picked up; other items still move past it. */
  disabled?: boolean;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** One item of a `SortableList`: its handle and whatever it shows. */
export function SortableItem({
  className,
  children,
  value,
  label,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the list reads it
  disabled: _,
  style,
  ...props
}: SortableItemProps) {
  const row = useContext(SortableRowContext);
  const muted = useColor('text-muted');
  const faint = useColor('disabled-text');
  if (!row) throw new Error('SortableItem must be inside a SortableList.');
  const { labels, lifted, disabled, first, last, handle, step } = row;
  const text = plainText(children);

  return (
    <AnimatedView
      role="listitem"
      {...props}
      className={cn(
        'min-h-16 flex-row items-center gap-3 rounded-xs bg-row py-3 pe-4 ps-3',
        first && 'rounded-t-lg',
        last && 'rounded-b-lg',
        lifted && 'rounded-lg bg-surface-raised shadow-elevation-3',
        className,
      )}
      style={[stateTransition(['backgroundColor', 'boxShadow', 'borderRadius']), style]}
    >
      {/* The ring is over the row, so that lifting it moves nothing. */}
      <AnimatedView
        aria-hidden
        pointerEvents="none"
        className="absolute inset-0 rounded-lg border-2 border-accent"
        style={[{ opacity: lifted ? 1 : 0 }, stateTransition(['opacity'])]}
      />
      <GestureDetector gesture={handle}>
        <View
          accessible
          accessibilityRole="button"
          accessibilityLabel={`${labels.handle} ${label ?? text ?? value}`}
          accessibilityHint={labels.instructions}
          accessibilityState={{ disabled }}
          accessibilityActions={
            disabled
              ? []
              : [
                  { name: 'up', label: labels.moveUp },
                  { name: 'down', label: labels.moveDown },
                ]
          }
          onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'up' ? -1 : 1)}
          hitSlop={4}
          className="size-10 items-center justify-center rounded-control"
        >
          <GripVertical size={18} color={disabled ? faint : muted} />
        </View>
      </GestureDetector>
      <View className="min-w-0 flex-1 flex-row items-center gap-3">
        {text === undefined ? (
          children
        ) : (
          <Text size="sm" weight="medium" className="shrink">
            {text}
          </Text>
        )}
      </View>
    </AnimatedView>
  );
}
