import { useCallback, useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { AnimatedView } from '../../../lib/animated';
import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { fade } from '../../../lib/motion';
import { present } from '../../../lib/present';
import { useControllableState } from '../../../lib/use-controllable-state';
import { useLiveRegion } from '../../../lib/use-announcement';
import { Text } from '../../typography/text';
import { CheckboxGroupContext, type CheckboxGroupLayout } from './checkbox-group-context';

export interface CheckboxGroupProps extends ViewProps {
  ref?: Ref<ComponentRef<typeof View>>;
  className?: string;
  /** The name of the group. */
  label?: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  /** Marks the boxes invalid and shows this under them. */
  error?: ReactNode;
  /**
   * `tiles` takes `CheckboxTile`s; `nested` puts the checkboxes without `parent`
   * under the one with it.
   * @default 'vertical'
   */
  layout?: CheckboxGroupLayout;
  /** The values of the checked boxes. */
  value?: string[];
  /** @default [] */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The values a `parent` checkbox stands for. */
  allValues?: string[];
  /** @default false */
  disabled?: boolean;
}

const layouts: Record<CheckboxGroupLayout, string> = {
  vertical: 'items-start gap-3',
  horizontal: 'flex-row flex-wrap items-start gap-x-6 gap-y-3',
  // The outer corners are the container's, the inner ones each tile's.
  tiles: 'gap-0.5 overflow-hidden rounded-lg',
  nested: 'items-start gap-3',
};

const motion = fade('quick', 'fast');
const none: string[] = [];

/** Checkboxes that make up one value. */
export function CheckboxGroup({
  className,
  label,
  description,
  error,
  layout = 'vertical',
  value: valueProp,
  defaultValue = none,
  onValueChange,
  allValues = none,
  disabled = false,
  children,
  ...props
}: CheckboxGroupProps) {
  const [value, setValue] = useControllableState(valueProp, defaultValue, onValueChange);
  const invalid = present(error);
  const tone = disabled ? 'disabled' : 'default';
  useLiveRegion(invalid && typeof error === 'string' ? error : undefined);
  const [locked, setLocked] = useState<string[]>([]);
  const lock = useCallback((entry: string) => {
    setLocked((all) => [...all, entry]);
    return () =>
      setLocked((all) => {
        const at = all.indexOf(entry);
        return all.filter((_, index) => index !== at);
      });
  }, []);

  return (
    <View role="group" {...props} className={cn('w-full', className)}>
      <AutoHeight>
        {present(label) || present(description) ? (
          <AnimatedView entering={motion.entering} exiting={motion.exiting} className="pb-2.5">
            {present(label) ? (
              <Text size="sm" tone={tone} className="text-label-sm">
                {label}
              </Text>
            ) : null}
            {present(description) ? (
              <Text size="xs" tone={disabled ? 'disabled' : 'muted'} className="pt-0.5">
                {description}
              </Text>
            ) : null}
          </AnimatedView>
        ) : null}
      </AutoHeight>
      <CheckboxGroupContext
        value={{
          value,
          onValueChange: setValue,
          allValues,
          layout,
          disabled,
          invalid,
          locked,
          lock,
        }}
      >
        <View className={layouts[layout]}>{children}</View>
      </CheckboxGroupContext>
      <AutoHeight>
        {invalid && error !== true ? (
          <AnimatedView
            key={typeof error === 'string' ? error : 'node'}
            entering={motion.entering}
            exiting={motion.exiting}
            className="pt-1.5"
          >
            <Text
              size="xs"
              tone={disabled ? 'disabled' : 'danger'}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              {error}
            </Text>
          </AnimatedView>
        ) : null}
      </AutoHeight>
    </View>
  );
}
