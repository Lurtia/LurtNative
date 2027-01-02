import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useEffect, useState, type ReactNode, type ComponentRef, type Ref } from 'react';
import { I18nManager, View, type PressableProps, type ViewProps } from 'react-native';
import {
  FadeIn,
  FadeOut,
  Keyframe,
  LayoutAnimationConfig,
  ReduceMotion,
  useReducedMotion,
} from 'react-native-reanimated';

import { AnimatedPressable, AnimatedText, AnimatedView } from '../../../lib/animated';
import { cn } from '../../../lib/cn';
import { bezier, layout, moveTransition, stateTransition } from '../../../lib/motion';
import { useControllableState } from '../../../lib/use-controllable-state';
import { durations } from '../../../theme/tokens';
import { useColor } from '../../../theme/use-theme';
import { usePressState } from '../../forms/button/use-press-state';
import { inkTransition } from '../internal/ink';
import { paginationRange } from './pagination-range';

/** What a pager item is: a page number or one of the arrows. */
export type PaginationItemVariant = 'number' | 'previous' | 'next';

export interface PaginationItemProps extends Omit<PressableProps, 'children' | 'style'> {
  className?: string;
  /** The Figma `Type` property. @default 'number' */
  variant?: PaginationItemVariant;
  /** Marks the page being shown. @default false */
  current?: boolean;
  /** Width and height. @default 36 */
  size?: number;
  children?: ReactNode;
  style?: ViewProps['style'];
  ref?: Ref<ComponentRef<typeof View>>;
}

/** One round item of a pager: a page number or an arrow. */
export function PaginationItem({
  className,
  variant = 'number',
  current = false,
  size = 36,
  disabled,
  children,
  ...props
}: PaginationItemProps) {
  const color = useColor(disabled ? 'disabled-text' : 'text');
  const reduced = useReducedMotion();
  const { pressed, hovered, handlers } = usePressState(props);
  const Arrow = variant === 'previous' ? ChevronLeft : variant === 'next' ? ChevronRight : null;

  return (
    <AnimatedPressable
      role="button"
      aria-label={
        variant === 'previous' ? 'Previous page' : variant === 'next' ? 'Next page' : undefined
      }
      hitSlop={4}
      {...props}
      {...handlers}
      disabled={disabled}
      accessibilityState={{ selected: current, disabled: Boolean(disabled) }}
      className={cn('items-center justify-center overflow-hidden rounded-control', className)}
      style={[
        { width: size, height: size },
        moveTransition(['width', 'height'], 'base', reduced),
        props.style,
      ]}
    >
      <AnimatedView
        aria-hidden
        pointerEvents="none"
        className="absolute inset-0 bg-surface-hover"
        style={[
          { opacity: !disabled && !current && (pressed || hovered) ? 1 : 0 },
          stateTransition(['opacity'], pressed),
        ]}
      />
      {Arrow ? (
        <View style={I18nManager.isRTL ? { transform: [{ scaleX: -1 }] } : undefined}>
          <Arrow size={16} color={color} />
        </View>
      ) : typeof children === 'string' || typeof children === 'number' ? (
        <AnimatedText
          maxFontSizeMultiplier={maxScale}
          className={cn('text-label-md', current ? 'text-on-accent' : 'text-text')}
          style={{ includeFontPadding: false }}
        >
          {children}
        </AnimatedText>
      ) : (
        children
      )}
    </AnimatedPressable>
  );
}

export interface PaginationProps extends Omit<ViewProps, 'children'> {
  className?: string;
  /** How many pages there are. Below 1 the pager shows a single page. */
  count: number;
  /** The current page, from 1, when controlled. Kept within 1 and `count`. */
  page?: number;
  /** The page first shown, when uncontrolled. @default 1 */
  defaultPage?: number;
  /**
   * Called with the page the user picks, and, when uncontrolled, with the last
   * page once `count` no longer reaches the one shown.
   */
  onPageChange?: (page: number) => void;
  /** Pages shown on each side of the current one. @default 1 */
  siblingCount?: number;
  /** Disables every item. @default false */
  disabled?: boolean;
  /** The name of the previous arrow. @default 'Previous page' */
  previousLabel?: string;
  /** The name of the next arrow. @default 'Next page' */
  nextLabel?: string;
  /** The name of a page's button. @default (page) => `Page ${page}` */
  getPageLabel?: (page: number) => string;
  ref?: Ref<ComponentRef<typeof View>>;
}

const gapSize = 4;

// The squares have one size, which the fill that slides between them relies on.
const maxScale = 1.4;

/** A finite whole number, whatever a calculation handed in. */
const whole = (value: number, fallback: number) =>
  Number.isFinite(value) ? Math.floor(value) : fallback;

/** A number that joins the pager takes a short step the way the numbers move. */
function arrive(from: number) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateX: from }] },
    100: { opacity: 1, transform: [{ translateX: 0 }], easing: bezier('standard') },
  }).duration(durations.base);
}

const appear = FadeIn.duration(durations.quick).reduceMotion(ReduceMotion.Never);
const vanish = FadeOut.duration(durations.instant).reduceMotion(ReduceMotion.Never);

/**
 * Page numbers between a previous and a next arrow. The fill slides to the
 * current page and the numbers glide to their new places. On a narrow screen
 * the items shrink to fit.
 */
export function Pagination({
  count,
  page,
  defaultPage = 1,
  onPageChange,
  siblingCount = 1,
  disabled = false,
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
  getPageLabel = (number) => `Page ${number}`,
  className,
  onLayout,
  ...props
}: PaginationProps) {
  const reduced = useReducedMotion();
  const total = Math.max(1, whole(count, 1));
  const clamp = (value: number) => Math.min(total, Math.max(1, whole(value, 1)));
  const [picked, setPicked] = useControllableState(
    page === undefined ? undefined : clamp(page),
    whole(defaultPage, 1),
    onPageChange,
  );
  const current = clamp(picked);
  // The pages ran out from under an uncontrolled pager: the last one is the page
  // now, also should they come back. No pages at all is data still on its way.
  const beyond = page === undefined && count >= 1 && picked > total;
  useEffect(() => {
    if (beyond) setPicked(total);
  }, [beyond, total, setPicked]);
  const items = paginationRange(current, total, Math.max(0, whole(siblingCount, 1)));
  const at = items.indexOf(current);

  // Every item is as wide as the next, 36pt unless the numbers need more, and
  // shrinks with the others when there is no room.
  const [room, setRoom] = useState<number>();
  const wanted = Math.max(36, String(total).length * 9 + 8);
  const slots = items.length + 2;
  const size =
    room === undefined
      ? wanted
      : Math.max(0, Math.min(wanted, Math.floor((room - gapSize * (slots - 1)) / slots)));
  const step = size + gapSize;
  // The longest number stays inside its square.
  const fit = Math.max(1, Math.min(maxScale, size / (String(total).length * 9 + 2)));

  // What the slots said last, to know which way the numbers are moving and which
  // of them are on their way out.
  const shown = items.join();
  const [seen, setSeen] = useState({
    page: current,
    shown,
    items,
    direction: 1,
    leaving: [] as { value: number | string; slot: number }[],
  });
  if (seen.page !== current || seen.shown !== shown) {
    const direction =
      current === seen.page ? seen.direction : current < seen.page ? -1 : (1 as number);
    const gone = seen.items.flatMap((value, slot) =>
      // It takes a step the way the others move, as it fades.
      items.includes(value) ? [] : [{ value, slot: slot - direction }],
    );
    const still = seen.leaving.filter(({ value }) => !items.includes(value as number));
    setSeen({ page: current, shown, items, direction, leaving: [...still, ...gone] });
  }

  useEffect(() => {
    if (seen.leaving.length === 0) return;
    const timer = setTimeout(() => setSeen((now) => ({ ...now, leaving: [] })), durations.base);
    return () => clearTimeout(timer);
  }, [seen.leaving]);

  const side = I18nManager.isRTL ? -1 : 1;
  const enter = reduced ? appear : arrive(seen.direction * side * step);
  const move = moveTransition(['transform', 'width', 'height'], 'base', reduced);
  const glide = {
    ...moveTransition(['transform', 'width', 'height', 'opacity'], 'base', reduced),
    // One that leaves is out of sight before another reaches its place.
    transitionDuration: reduced
      ? [0, 0, 0, durations.instant]
      : [durations.base, durations.base, durations.base, durations.instant],
  } as object;
  const place = (slot: number) => [{ translateX: side * slot * step }];
  // In an order of their own: a view that moves among its siblings starts over.
  const labels = [
    ...items.map((value, slot) => ({ value, slot, out: false })),
    ...seen.leaving
      .filter(({ value }) => !items.includes(value as number))
      .map((label) => ({ ...label, out: true })),
  ].sort((a, b) => String(a.value).localeCompare(String(b.value)));

  const go = (next: number) => {
    if (next !== current) setPicked(next);
  };

  return (
    <View
      role="navigation"
      aria-label="Pagination"
      {...props}
      onLayout={(event) => {
        setRoom(event.nativeEvent.layout.width);
        onLayout?.(event);
      }}
      className={cn('w-full items-start', className)}
    >
      <View className="flex-row items-center" style={{ gap: gapSize }}>
        <PaginationItem
          variant="previous"
          aria-label={previousLabel}
          size={size}
          disabled={disabled || current === 1}
          onPress={() => go(current - 1)}
        />
        <View className="flex-row" style={{ gap: gapSize }}>
          {/* The fill, under the slots. It stays where it is as they are pressed. */}
          <AnimatedView
            aria-hidden
            pointerEvents="none"
            testID="pagination-pill"
            className={cn(
              'absolute start-0 top-0 rounded-control',
              disabled ? 'bg-disabled-bg' : 'bg-accent',
            )}
            style={[{ width: size, height: size, transform: place(at) }, move]}
          />
          <LayoutAnimationConfig skipEntering>
            {/* The slots are keyed by their place: they join or leave only when
                `count` or `siblingCount` changes. */}
            {items.map((value, slot) => {
              const gap = typeof value !== 'number';
              return (
                <AnimatedView key={slot} entering={appear} exiting={vanish} layout={layout()}>
                  <PaginationItem
                    size={size}
                    aria-label={gap ? undefined : getPageLabel(value)}
                    aria-hidden={gap}
                    accessibilityElementsHidden={gap}
                    importantForAccessibility={gap ? 'no-hide-descendants' : 'yes'}
                    current={value === current}
                    disabled={disabled || gap}
                    onPress={gap ? undefined : () => go(value)}
                  />
                </AnimatedView>
              );
            })}
            {/* The numbers, keyed by what they say, so each glides to its slot. */}
            <View
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              className="absolute inset-0"
            >
              {labels.map(({ value, slot, out }) => (
                <AnimatedView
                  key={value}
                  className="absolute start-0 top-0"
                  style={[
                    { width: size, height: size, opacity: out ? 0 : 1, transform: place(slot) },
                    glide,
                  ]}
                >
                  <AnimatedView entering={enter} className="flex-1 items-center justify-center">
                    <AnimatedText
                      maxFontSizeMultiplier={fit}
                      className={cn(
                        'text-label-md',
                        disabled && typeof value === 'number'
                          ? 'text-disabled-text'
                          : value === current && !out
                            ? 'text-on-accent'
                            : 'text-text',
                      )}
                      style={[
                        { includeFontPadding: false },
                        inkTransition(value === current && !out, ['color']),
                      ]}
                    >
                      {typeof value === 'number' ? value : '…'}
                    </AnimatedText>
                  </AnimatedView>
                </AnimatedView>
              ))}
            </View>
          </LayoutAnimationConfig>
        </View>
        <PaginationItem
          variant="next"
          aria-label={nextLabel}
          size={size}
          disabled={disabled || current === total}
          onPress={() => go(current + 1)}
        />
      </View>
    </View>
  );
}
