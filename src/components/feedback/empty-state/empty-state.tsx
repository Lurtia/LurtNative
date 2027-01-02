import Folder from 'lucide-react-native/icons/folder';
import Search from 'lucide-react-native/icons/search';
import TriangleAlert from 'lucide-react-native/icons/triangle-exclamation-point';
import { type ReactNode, type ComponentRef, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { AutoHeight } from '../../../lib/auto-height';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { renderIcon } from '../../../lib/icon';
import { present } from '../../../lib/present';
import { useColor } from '../../../theme/use-theme';
import { Heading, Text } from '../../typography/text';
import { Crossfade, textKey } from '../shared/crossfade';

export type EmptyStateDensity = 'default' | 'compact';
export type EmptyStateVariant = 'no-data' | 'no-results' | 'error';
export type EmptyStateTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const icons = { 'no-data': Folder, 'no-results': Search, error: TriangleAlert };

const tones: Record<
  EmptyStateTone,
  { circle: string; ink: 'text-muted' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  neutral: { circle: 'bg-row', ink: 'text-muted' },
  success: { circle: 'bg-success-soft', ink: 'success' },
  warning: { circle: 'bg-warning-soft', ink: 'warning' },
  danger: { circle: 'bg-danger-soft', ink: 'danger' },
  info: { circle: 'bg-info-soft', ink: 'info' },
};

const sizes = {
  default: { root: 'p-8', gap: 12, stack: 'gap-3', circle: 'size-18', icon: 32 },
  compact: { root: 'p-5', gap: 8, stack: 'gap-2', circle: 'size-12', icon: 22 },
};

export interface EmptyStateProps extends Omit<ViewProps, 'children'> {
  /** @default 'default' */
  density?: EmptyStateDensity;
  /** What there is nothing of. It picks the icon. @default 'no-data' */
  variant?: EmptyStateVariant;
  /** The colour of the icon. @default 'neutral', or 'danger' for an `error` */
  tone?: EmptyStateTone;
  /** Instead of the colour of the `tone`; its circle gets a tint of it. */
  iconColor?: string;
  /** Instead of the icon of the `type`. `null` leaves it out. */
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  /** More under the description, such as a list of hints. */
  children?: ReactNode;
  /** Buttons at the end. */
  action?: ReactNode;
  /** A change of it cross-fades the whole content. @default type */
  swapKey?: string;
  className?: string;
  ref?: Ref<ComponentRef<typeof View>>;
}

/** What shows where there is nothing to show. */
export function EmptyState({
  density = 'default',
  variant = 'no-data',
  tone = variant === 'error' ? 'danger' : 'neutral',
  iconColor,
  icon,
  title,
  description,
  children,
  action,
  swapKey = variant,
  className,
  ...props
}: EmptyStateProps) {
  const style = sizes[density];
  const { circle, ink } = tones[tone];
  const toned = useColor(ink);
  const Icon = icons[variant];
  const glyph = icon === undefined ? <Icon size={style.icon} /> : icon;

  return (
    <View {...props} className={cn('w-full rounded-xl', style.root, className)}>
      <Crossfade swapKey={swapKey}>
        <View className={cn('items-center', style.stack)}>
          <Collapse open={present(glyph)} gap={style.gap} boxClassName="self-stretch">
            <View className="items-center">
              <View
                aria-hidden
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className={cn(
                  'items-center justify-center overflow-hidden rounded-full',
                  style.circle,
                  !iconColor && circle,
                )}
              >
                {iconColor ? (
                  <View
                    className="absolute inset-0 opacity-[0.14]"
                    style={{ backgroundColor: iconColor }}
                  />
                ) : null}
                {renderIcon(glyph, { size: style.icon, color: iconColor ?? toned })}
              </View>
            </View>
          </Collapse>
          <Collapse open={present(title)} gap={style.gap} boxClassName="self-stretch">
            <Crossfade swapKey={textKey(title)}>
              {density === 'compact' ? (
                <Text
                  size="md"
                  weight="semibold"
                  accessibilityRole="header"
                  className="text-center"
                >
                  {title}
                </Text>
              ) : (
                <Heading level="h4" className="text-center">
                  {title}
                </Heading>
              )}
            </Crossfade>
          </Collapse>
          <Collapse open={present(description)} gap={style.gap} boxClassName="self-stretch">
            <Crossfade swapKey={textKey(description)}>
              <Text size={density === 'compact' ? 'xs' : 'md'} tone="muted" className="text-center">
                {description}
              </Text>
            </Crossfade>
          </Collapse>
          <Collapse open={present(children)} gap={style.gap} boxClassName="self-stretch">
            <AutoHeight>{children}</AutoHeight>
          </Collapse>
          <Collapse open={present(action)} gap={style.gap} bleed={4} boxClassName="self-stretch">
            <View className="flex-row flex-wrap justify-center gap-2 pt-1">{action}</View>
          </Collapse>
        </View>
      </Crossfade>
    </View>
  );
}
