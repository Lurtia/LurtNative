import { type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { Members } from '../../../lib/members';
import { useControllableState } from '../../../lib/use-controllable-state';
import { ToggleGroupContext, type ToggleSize } from './toggle-group-context';

export type ToggleGroupVariant = 'joined' | 'separate';
export type ToggleGroupSize = 'sm' | 'md' | 'lg';

export interface ToggleGroupProps extends ViewProps {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** `joined` puts them on one track; `separate` outlines each. @default 'joined' */
  variant?: ToggleGroupVariant;
  /** @default 'sm' */
  size?: ToggleGroupSize;
  /** @default 'horizontal' */
  orientation?: 'horizontal' | 'vertical';
  /** The values of the toggles that are on. */
  value?: string[];
  /** @default [] */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Lets more than one be on. @default false */
  multiple?: boolean;
  /** @default false */
  disabled?: boolean;
}

const toggleSizes: Record<ToggleGroupSize, ToggleSize> = { sm: 'xs', md: 'sm', lg: 'md' };
const tracks: Record<ToggleGroupSize, string> = {
  sm: 'rounded-control-sm',
  md: 'rounded-control-md',
  lg: 'rounded-control-lg',
};
const none: string[] = [];

/** `Toggle`s that make up one value. Name it with `aria-label`. */
export function ToggleGroup({
  className,
  variant = 'joined',
  size = 'sm',
  orientation = 'horizontal',
  value: valueProp,
  defaultValue = none,
  onValueChange,
  multiple = false,
  disabled = false,
  children,
  ...props
}: ToggleGroupProps) {
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const joined = variant === 'joined';
  const vertical = orientation === 'vertical';

  const toggle = (entry: string) => {
    if (value.includes(entry)) setValue(value.filter((other) => other !== entry));
    else setValue(multiple ? [...value, entry] : [entry]);
  };

  return (
    <ToggleGroupContext
      value={{
        variant: joined ? 'ghost' : 'outline',
        size: toggleSizes[size],
        joined,
        disabled,
        value,
        toggle,
      }}
    >
      <View
        role="group"
        {...props}
        className={cn(
          'max-w-full self-start',
          !vertical && 'flex-row flex-wrap',
          vertical && 'min-w-35',
          joined ? cn('gap-0.5 bg-row p-1', tracks[size]) : 'gap-2',
          className,
        )}
      >
        <Members>{children}</Members>
      </View>
    </ToggleGroupContext>
  );
}
