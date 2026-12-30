import { useContext } from 'react';

import { cn } from '../../../lib/cn';
import { Button, type ButtonProps } from '../button/button';
import { IconButton, type IconButtonProps } from '../button/icon-button';
import { addonHeights, InputGroupContext } from './input-group-context';

export type InputAddonButtonProps = Omit<ButtonProps, 'size' | 'loading' | 'loadingLabel'>;

/** A small button inside an `InputGroup`, such as Copy. */
export function InputAddonButton({
  className,
  variant = 'soft',
  disabled,
  ...props
}: InputAddonButtonProps) {
  const group = useContext(InputGroupContext);
  return (
    <Button
      {...props}
      variant={variant}
      size={group.size === 'lg' ? 'md' : 'sm'}
      disabled={group.disabled || disabled}
      className={cn(group.size === 'sm' && 'min-h-6 py-1', className)}
    />
  );
}

export type InputAddonIconButtonProps = Omit<
  IconButtonProps,
  'variant' | 'size' | 'loading' | 'loadingLabel'
>;

/** A grey icon button inside an `InputGroup`. Name it with `aria-label`. */
export function InputAddonIconButton({
  className,
  disabled,
  ...props
}: InputAddonIconButtonProps) {
  const group = useContext(InputGroupContext);
  return (
    <IconButton
      {...props}
      variant="ghost-neutral"
      size={group.size === 'lg' ? 'md' : 'sm'}
      disabled={group.disabled || disabled}
      className={cn(addonHeights[group.size], group.size === 'sm' && 'w-6', className)}
    />
  );
}
