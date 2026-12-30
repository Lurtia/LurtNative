import { ChevronRight } from 'lucide-react-native';
import { Children, isValidElement, type ReactNode } from 'react';
import { I18nManager, View, type PressableProps, type ViewProps } from 'react-native';
import { FadeIn, LayoutAnimationConfig, ReduceMotion } from 'react-native-reanimated';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { renderIcon } from '../../../lib/icon';
import { bezier, fade, layout, stateTransition } from '../../../lib/motion';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';

export interface BreadcrumbsProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** `Breadcrumb`s, each with a `key` that stays with its page. */
  children: ReactNode;
}

/**
 * A trail of `Breadcrumb`s, which wraps onto more lines where it does not fit.
 * Crumbs that come and go fade, and the trail eases to its new size.
 */
export function Breadcrumbs({ className, children, ...props }: BreadcrumbsProps) {
  const color = useColor('text-subtle');

  return (
    <View
      role="navigation"
      aria-label="Breadcrumb"
      {...props}
      className={cn('w-full items-start', className)}
    >
      <AutoHeight>
        <LayoutAnimationConfig skipEntering>
          {/* 20px is a pill at one line, and stays concentric with the crumbs on more. */}
          <AnimatedView
            layout={layout()}
            className="max-w-full flex-row flex-wrap items-center gap-1 self-start rounded-control-md bg-surface-inset p-1"
          >
            {Children.toArray(children)
              .filter(isValidElement)
              .map((crumb, index) => (
                <AnimatedView
                  key={crumb.key}
                  // One that leaves is gone before the trail closes over it.
                  {...fade('quick', 'instant')}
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
          </AnimatedView>
        </LayoutAnimationConfig>
      </AutoHeight>
    </View>
  );
}

export interface BreadcrumbProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  /** A 16px icon before the label. A crumb with no label needs an `aria-label`. */
  icon?: ReactNode;
  /** The page being shown, normally the last crumb. @default false */
  current?: boolean;
  children?: ReactNode;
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
  const text = typeof children === 'string' || typeof children === 'number';

  return (
    <AnimatedPressable
      accessible
      role={interactive ? 'link' : undefined}
      accessibilityState={{ selected: current }}
      hitSlop={interactive ? 6 : undefined}
      {...props}
      {...handlers}
      disabled={!interactive}
      onPress={onPress}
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
      {text ? (
        // A new label fades in.
        <AnimatedView key={String(children)} entering={relabel} className="shrink">
          <AnimatedText
            className={cn('text-label-md', current ? 'text-accent' : 'text-text-muted')}
            style={[{ includeFontPadding: false }, stateTransition(['color'])]}
          >
            {children}
          </AnimatedText>
        </AnimatedView>
      ) : (
        children
      )}
    </AnimatedPressable>
  );
}
