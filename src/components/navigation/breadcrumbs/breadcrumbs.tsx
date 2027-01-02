import ChevronRight from 'lucide-react-native/icons/chevron-right';
import {
  Children,
  isValidElement,
  useState,
  type ReactNode,
  type ComponentRef,
  type Ref,
} from 'react';
import { I18nManager, View, type PressableProps, type ViewProps } from 'react-native';
import {
  FadeIn,
  LayoutAnimationConfig,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { bezier, fade, layout, stateTransition } from '../../../lib/motion';
import { plainText, textRuns } from '../../../lib/plain-text';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { leave, resize, TrailSurface } from './trail-surface';

export interface BreadcrumbsProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** `Breadcrumb`s, each with a `key` that stays with its page. */
  children: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * A trail of `Breadcrumb`s, which wraps onto more lines where it does not fit.
 * The trail widens before a new crumb fades in, and a crumb that leaves fades out
 * before the trail closes over it.
 */
export function Breadcrumbs({ className, children, ...props }: BreadcrumbsProps) {
  const color = useColor('text-subtle');
  const reduced = useReducedMotion();
  const crumbs = Children.toArray(children).filter(isValidElement);

  // Whether a crumb left in the same update, so that a new one waits for it too.
  const keys = crumbs.map((crumb) => String(crumb.key));
  const [trail, setTrail] = useState({ keys, left: false });
  if (trail.keys.length !== keys.length || trail.keys.some((key, i) => key !== keys[i])) {
    setTrail({ keys, left: trail.keys.some((key) => !keys.includes(key)) });
  }
  // Under reduced motion the trail changes size at once, so there is nothing to wait for.
  const wait = (trail.left ? leave : 0) + (reduced ? 0 : resize);

  return (
    <View
      role="navigation"
      aria-label="Breadcrumb"
      {...props}
      className={cn('w-full items-start', className)}
    >
      <TrailSurface>
        <LayoutAnimationConfig skipEntering>
          {crumbs.map((crumb, index) => (
            <AnimatedView
              key={crumb.key}
              entering={arrive(wait)}
              exiting={fade('quick', 'fast').exiting}
              layout={layout()}
              className="max-w-full shrink flex-row items-center gap-1"
            >
              {index > 0 ? (
                <View
                  aria-hidden
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}
                >
                  <ChevronRight size={16} color={color} />
                </View>
              ) : null}
              {crumb}
            </AnimatedView>
          ))}
        </LayoutAnimationConfig>
      </TrailSurface>
    </View>
  );
}

const arrive = (wait: number) =>
  FadeIn.duration(durations.quick)
    .delay(wait)
    .easing(bezier('enter'))
    .reduceMotion(ReduceMotion.Never);

export interface BreadcrumbProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  /** A 16px icon before the label. A crumb with no label needs an `aria-label`. */
  icon?: ReactNode;
  /** The page being shown, normally the last crumb. @default false */
  current?: boolean;
  children?: ReactNode;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

const relabel = FadeIn.duration(durations.quick)
  .easing(bezier('enter'))
  .reduceMotion(ReduceMotion.Never);

/** A way back with `onPress`, otherwise text. */
export function Breadcrumb({
  className,
  icon,
  current = false,
  children,
  onPress,
  ...props
}: BreadcrumbProps) {
  const color = useColor(current ? 'accent' : 'text-muted');
  const { pressed, hovered, handlers } = usePressState(props);
  const interactive = Boolean(onPress) && !current;
  const text = plainText(children);
  const label = (content: string) => (
    <AnimatedText
      className={cn('text-label-md', current ? 'text-accent' : 'text-text-muted')}
      style={[{ includeFontPadding: false }, stateTransition(['color'])]}
    >
      {content}
    </AnimatedText>
  );

  return (
    <AnimatedPressable
      accessible
      role={interactive ? 'link' : undefined}
      accessibilityState={{ selected: current }}
      hitSlop={interactive ? 6 : undefined}
      {...props}
      {...handlers}
      // Not `disabled`, which would have the current page read as dimmed.
      onPress={interactive ? onPress : undefined}
      layout={layout()}
      className={cn(
        'min-h-8 shrink flex-row items-center justify-center gap-2 overflow-hidden rounded-control-sm px-3 py-1.5',
        className,
      )}
    >
      <AnimatedView
        aria-hidden
        pointerEvents="none"
        className="absolute inset-0 bg-accent-soft"
        style={[{ opacity: current ? 1 : 0 }, stateTransition(['opacity'])]}
      />
      <AnimatedView
        aria-hidden
        pointerEvents="none"
        className="absolute inset-0 bg-row-hover"
        style={[
          { opacity: interactive && (pressed || hovered) ? 1 : 0 },
          stateTransition(['opacity'], pressed),
        ]}
      />
      {icon ? (
        <View aria-hidden style={{ width: 16, height: 16 }}>
          {renderIcon(icon, { size: 16, color })}
        </View>
      ) : null}
      {text !== undefined ? (
        // A new label fades in.
        <AnimatedView key={text} entering={relabel} className="shrink">
          {label(text)}
        </AnimatedView>
      ) : (
        textRuns(children).map((run, index) =>
          typeof run === 'string' ? (
            <View key={`text-${index}`} className="shrink">
              {label(run)}
            </View>
          ) : (
            run
          ),
        )
      )}
    </AnimatedPressable>
  );
}
