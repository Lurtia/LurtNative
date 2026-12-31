import {
  Children,
  isValidElement,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import { View, type ViewProps } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { layout, usePresenceMotion } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';
import { TagGroupContext } from './tag-group-context';
import { tagReach } from './tag-variants';

export interface TagGroupProps extends ViewProps {
  className?: string;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * A wrapping row of tags or choice chips. One that is added fades in, one that is
 * removed from `children` (or closed) fades out, and the others glide to their
 * new places, also when a change of size moves them to another line.
 *
 * Each child needs a `key`; text outside an element is left out. It is a list:
 * name it with `aria-label`, or give it another `role`.
 */
export function TagGroup({ className, children, role = 'list', ...props }: TagGroupProps) {
  const motion = usePresenceMotion({ scale: 0.8, enter: 'base', exit: 'fast' });
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const all = Children.toArray(children).filter(isValidElement<{ open?: boolean }>);
  // A key that is gone and comes back starts over.
  const stale = [...closed].filter((key) => !all.some((child) => child.key === key));
  if (stale.length > 0) setClosed(new Set([...closed].filter((key) => !stale.includes(key))));
  const shown = all.filter((child) => child.props.open !== false && !closed.has(child.key!));

  // A glide restarted on every frame of a growing chip would leave the others behind.
  const [resizing, setResizing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const resize = () => {
    clearTimeout(timer.current);
    setResizing(true);
    timer.current = setTimeout(() => setResizing(false), durations.slow);
  };

  return (
    <AutoHeight hitSlop={tagReach}>
      <View
        hitSlop={tagReach}
        role={role}
        {...props}
        className={cn('flex-row flex-wrap items-center gap-1.5', className)}
      >
        <LayoutAnimationConfig skipEntering>
          {shown.map((child) => (
            <AnimatedView
              key={child.key}
              hitSlop={tagReach}
              role={role === 'list' ? 'listitem' : undefined}
              entering={motion.entering}
              exiting={motion.exiting}
              layout={resizing ? undefined : layout('base')}
              className="max-w-full"
            >
              <TagGroupContext
                value={{ close: () => setClosed(new Set(closed).add(child.key!)), resize }}
              >
                {child}
              </TagGroupContext>
            </AnimatedView>
          ))}
        </LayoutAnimationConfig>
      </View>
    </AutoHeight>
  );
}
