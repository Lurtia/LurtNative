import { Children, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { fade, layout } from '../../../lib/motion';
import { drawRuns } from '../../../lib/plain-text';

/** The Figma "Type" property. */
export type DividerVariant = 'full' | 'inset' | 'label';

export interface DividerProps extends ViewProps {
  /** Merged last: a class here wins over the divider's own. */
  className?: string;
  /**
   * The Figma "Type" property. `label` without a label draws a full line.
   * @default 'label' with children, else 'full'
   */
  variant?: DividerVariant;
  /**
   * `vertical` is a line between things in a row. It has no words, and no
   * `variant`.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
  /**
   * The words between the two lines. Only the label variant shows them. A label
   * that changes, comes or goes eases while the divider stays mounted.
   */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const words = fade('quick', 'fast');

/** Separates content without boxes. */
export function Divider({
  variant,
  orientation = 'horizontal',
  children,
  className,
  ...props
}: DividerProps) {
  const parts = Children.toArray(children).filter((child) => child !== '');
  const wanted = variant ?? (parts.length > 0 ? 'label' : 'full');
  const type = wanted === 'label' && parts.length === 0 ? 'full' : wanted;

  if (orientation === 'vertical') {
    return (
      <View
        role="separator"
        {...props}
        className={cn('h-10 w-px shrink-0 self-center bg-divider', className)}
      />
    );
  }

  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const label = type !== 'label' ? '' : isText ? parts.join('') : 'node';
  const line = (side: string) => (
    <AnimatedView
      key={side}
      layout={layout('base')}
      aria-hidden
      className="h-px flex-1 bg-divider"
    />
  );

  return (
    <View
      // Not a separator with words: that role would hide them from a screen reader.
      role={label ? undefined : 'separator'}
      {...props}
      className={cn('w-full shrink-0 flex-row items-center', type === 'inset' && 'px-4', className)}
    >
      <LayoutAnimationConfig skipEntering>
        {line('start')}
        {label ? (
          <AnimatedView
            key={label}
            entering={words.entering}
            exiting={words.exiting}
            layout={layout('base')}
            className={cn('min-h-5 shrink justify-center px-3', !isText && 'flex-row items-center')}
          >
            {isText ? (
              <AnimatedText
                className="text-center text-label-xs text-text-muted"
                style={{ includeFontPadding: false }}
              >
                {label}
              </AnimatedText>
            ) : (
              drawRuns(children, (run, key) => (
                <AnimatedText
                  key={key}
                  className="text-center text-label-xs text-text-muted"
                  style={{ includeFontPadding: false }}
                >
                  {run}
                </AnimatedText>
              ))
            )}
          </AnimatedView>
        ) : null}
        {line('end')}
      </LayoutAnimationConfig>
    </View>
  );
}
