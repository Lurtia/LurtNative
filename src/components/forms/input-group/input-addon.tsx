import { Children, useContext, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';

import { AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { IconSwap } from '../../../lib/icon-swap';
import { renderIcon } from '../../../lib/icon';
import { fade, layout } from '../../../lib/motion';
import { drawRuns } from '../../../lib/plain-text';
import { useColor } from '../../../theme/use-theme';
import { Text } from '../../typography/text';
import {
  addonHeights,
  addonTextSizes,
  addonWidths,
  InputGroupContext,
} from './input-group-context';

export interface InputAddonProps extends ViewProps {
  className?: string;
  /** `text` sits on a grey pill; `icon` is bare and decorative. @default 'text' */
  variant?: 'text' | 'icon';
  children?: ReactNode;
}

const iconPadding = { sm: 'px-1', md: 'px-2', lg: 'px-3' };
const motion = fade('quick', 'fast');

/** A fixed piece of text or an icon inside an `InputGroup`. */
export function InputAddon({ variant = 'text', className, children, ...props }: InputAddonProps) {
  const { size, disabled } = useContext(InputGroupContext);
  const color = useColor(disabled ? 'disabled-text' : 'text-muted');

  if (variant === 'icon') {
    const icon = (children as { type?: { displayName?: string } } | null)?.type?.displayName;
    return (
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        {...props}
        className={cn(
          'items-center justify-center',
          addonHeights[size],
          iconPadding[size],
          className,
        )}
      >
        <IconSwap name={icon ?? 'icon'}>{renderIcon(children, { size: 16, color })}</IconSwap>
      </View>
    );
  }

  // Text cross-fades when it changes; anything else is left as the caller built it.
  const parts = Children.toArray(children);
  const isText = parts.every((part) => typeof part === 'string' || typeof part === 'number');
  const text = isText ? parts.join('') : '';

  return (
    <AnimatedView
      layout={layout('quick')}
      {...props}
      className={cn(
        'flex-row items-center justify-center rounded-control px-2.5',
        addonHeights[size],
        addonWidths[size],
        disabled ? 'bg-row/0' : 'bg-row',
        // No text, no pill.
        isText && !text && 'min-w-0 bg-row/0 px-0',
        className,
      )}
    >
      {isText ? (
        <LayoutAnimationConfig skipEntering>
          <AnimatedView key={text} entering={motion.entering} exiting={motion.exiting}>
            <Text
              size={addonTextSizes[size]}
              tone={disabled ? 'disabled' : 'muted'}
              numberOfLines={1}
            >
              {text}
            </Text>
          </AnimatedView>
        </LayoutAnimationConfig>
      ) : (
        drawRuns(children, (run, key) => (
          <Text key={key} size={addonTextSizes[size]} tone={disabled ? 'disabled' : 'muted'}>
            {run}
          </Text>
        ))
      )}
    </AnimatedView>
  );
}
