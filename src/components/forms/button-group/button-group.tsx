import { type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { Members } from '../../../lib/members';
import type { ButtonSize } from '../button/button-styles';
import { ButtonGroupContext, type ButtonGroupVariant } from './button-group-context';

export interface ButtonGroupProps extends ViewProps {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** Of every button inside. @default 'primary' */
  variant?: ButtonGroupVariant;
  /** Of every button inside. @default 'sm' */
  size?: ButtonSize;
  /** @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
  /** @default false */
  disabled?: boolean;
}

/**
 * `Button`s and `IconButton`s joined into one shape. A button's own `variant`
 * or `size` wins over the group's.
 */
export function ButtonGroup({
  variant = 'primary',
  size = 'sm',
  orientation = 'horizontal',
  disabled = false,
  className,
  children,
  ...props
}: ButtonGroupProps) {
  const vertical = orientation === 'vertical';

  return (
    <View
      role="group"
      {...props}
      className={cn('max-w-full gap-0.5 self-start', !vertical && 'flex-row', className)}
    >
      <Members
        wrap={(member, index, count) => (
          <ButtonGroupContext
            value={{
              variant,
              size,
              disabled,
              vertical,
              first: index === 0,
              last: index === count - 1,
            }}
          >
            {member}
          </ButtonGroupContext>
        )}
      >
        {children}
      </Members>
    </View>
  );
}
