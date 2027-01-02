import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  AccessibilityInfo,
  Pressable,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollView,
  type ViewProps,
} from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { AnimatedText } from '../../../lib/animated';
import { useScreenReader } from '../../../lib/use-screen-reader';
import { cn } from '../../../lib/cn';
import { Collapse } from '../../../lib/collapse';
import { fade, timing } from '../../../lib/motion';
import { usePresenceList } from '../../../lib/use-presence-list';
import { durations } from '../../../theme/tokens';
import { IconButton } from '../../forms/button';
import { Text } from '../../typography/text';
import { CarouselMarks, CarouselThumbnails } from './carousel-picker';
import {
  CarouselSlideContext,
  type CarouselSlideProps,
  type CarouselVariant,
} from './carousel-slide';

/** How the carousel says which slide is shown. */
export type CarouselIndicator = 'dots' | 'bars' | 'counter' | 'none';

const indicators: Record<CarouselVariant, CarouselIndicator> = {
  single: 'dots',
  peek: 'bars',
  gallery: 'counter',
};

/** Between two slides. */
const gap = 12;
/** The share of the width a slide takes when its neighbours are in view. */
const peek = 0.8;

export interface CarouselProps extends Omit<ViewProps, 'children'> {
  /** Added to the carousel's own classes. */
  className?: string;
  /** @default 'single' */
  variant?: CarouselVariant;
  /** The index of the slide shown, when controlled. */
  value?: number;
  /** The index of the slide shown first, when uncontrolled. @default 0 */
  defaultValue?: number;
  /** Called with the index of the slide the reader asks for. */
  onValueChange?: (value: number) => void;
  /**
   * Dots, bars or a "2 / 5" counter. Bars pick a slide when pressed; dots do
   * when there are no arrows.
   * @default 'dots' in `single`, 'bars' in `peek`, 'counter' in `gallery`
   */
  indicator?: CarouselIndicator;
  /** Buttons to the previous and the next slide. @default true in `single` */
  arrows?: boolean;
  /** The names of the two buttons. */
  previousLabel?: string;
  nextLabel?: string;
  /** The name of the group of dots, bars or thumbnails. @default 'Choose slide' */
  pickerLabel?: string;
  /** The name of one of them. @default `Go to slide ${slide}` */
  goToLabel?: (slide: number) => string;
  /** The name of a slide, also announced on a change. @default `${slide} of ${count}` */
  slideLabel?: (slide: number, count: number) => string;
  /** The name of the area the slides are in. @default 'Slides' */
  slidesLabel?: string;
  /** `CarouselSlide`s, each with a `key`. */
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

const swap = fade('quick', 'fast');
// The new number waits for the old one to leave.
const turn = fade('quick', 'fast').entering.delay(durations.fast);

function Counter({ index, count }: { index: number; count: number }) {
  const position = `${index + 1} / ${count}`;
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="min-h-7 justify-center rounded-control bg-row px-3"
    >
      {/* The widest it gets, so that its width stays. */}
      <Text size="sm" weight="semibold" className="opacity-0">
        {`${count} / ${count}`}
      </Text>
      <View className="absolute inset-0 items-center justify-center">
        <AnimatedText
          key={position}
          entering={turn}
          exiting={swap.exiting}
          className="absolute text-label-sm font-semibold text-text"
          style={{ includeFontPadding: false }}
        >
          {position}
        </AnimatedText>
      </View>
    </View>
  );
}

/**
 * Slides to swipe through, made of `CarouselSlide`s: swipe, press the arrows,
 * the indicator or a neighbour in view. It never moves by itself. Slides added
 * or removed later animate in and out. Name it with `aria-label`.
 */
export function Carousel({
  className,
  variant = 'single',
  value,
  defaultValue = 0,
  onValueChange,
  indicator = indicators[variant],
  arrows = variant === 'single',
  previousLabel = 'Previous slide',
  nextLabel = 'Next slide',
  pickerLabel = 'Choose slide',
  goToLabel = (slide) => `Go to slide ${slide}`,
  slideLabel = (slide, count) => `${slide} of ${count}`,
  slidesLabel = 'Slides',
  children,
  ...props
}: CarouselProps) {
  const slides = useMemo(
    () => Children.toArray(children).filter(isValidElement) as ReactElement<CarouselSlideProps>[],
    [children],
  );
  const keys = slides.map((slide) => String(slide.key));
  const count = keys.length;
  const clamp = (at: number) => Math.min(Math.max(at, 0), Math.max(count - 1, 0));
  const { entries, exited, entered } = usePresenceList(slides, (slide) => String(slide.key));

  // Kept by key: slides that come and go before it do not change the one shown.
  const [own, setOwn] = useState(() => ({ key: keys[defaultValue], index: defaultValue }));
  const found = own.key === undefined ? -1 : keys.indexOf(own.key);
  const index = clamp(value ?? (found === -1 ? own.index : found));
  if (value === undefined && count > 0 && (own.index !== index || own.key !== keys[index])) {
    setOwn({ key: keys[index], index });
  }

  const goTo = (next: number) => {
    const at = clamp(next);
    if (at === index) return;
    if (value === undefined) setOwn({ key: keys[at], index: at });
    onValueChange?.(at);
    AccessibilityInfo.announceForAccessibility(slideLabel(at + 1, count));
  };

  const [width, setWidth] = useState(0);
  const slideWidth = variant === 'peek' ? Math.round(width * peek) : width;
  const interval = slideWidth + gap;

  // Where the scroll view starts. Only that: a changed `contentOffset` moves it at
  // once, ahead of the animated scroll.
  const [start, setStart] = useState<{ x: number; y: number }>();
  if (start === undefined && width > 0) setStart({ x: index * interval, y: 0 });

  const reduced = useReducedMotion();
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const x = useSharedValue(0);
  const step = useSharedValue(0);
  const progress = useSharedValue(index);
  const opacity = useSharedValue(1);
  useEffect(() => {
    step.set(slideWidth > 0 ? interval : 0);
  }, [interval, slideWidth, step]);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      x.set(event.contentOffset.x);
      if (step.value > 0) progress.set(x.value / step.value);
    },
  });
  const faded = useAnimatedStyle(() => ({ opacity: opacity.value }));

  // Where the scroll view is, or is on its way to.
  const at = useRef({ index, interval });
  const dragged = useRef(false);
  const [settles, setSettles] = useState(0);
  const reader = useScreenReader();
  useEffect(() => {
    if (slideWidth <= 0) return;
    const resized = at.current.interval !== interval;
    if (at.current.index === index && !resized) return;
    at.current = { index, interval };
    const animated = !reduced && !resized;
    scroller.current?.scrollTo({ x: index * interval, animated });
    // Without motion the new slide fades in where the old one was.
    if (!animated) {
      progress.set(index);
      if (!resized) {
        opacity.set(0);
        opacity.set(withTiming(1, timing('base', 'enter')));
      }
    }
  }, [index, interval, slideWidth, reduced, settles, opacity, progress]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    // A screen reader scrolls with no drag to tell of it.
    if ((!dragged.current && !reader) || slideWidth <= 0) return;
    const next = clamp(Math.round(event.nativeEvent.contentOffset.x / interval));
    dragged.current = false;
    at.current = { index: next, interval };
    goTo(next);
    // A controlled carousel that said no goes back.
    setSettles((times) => times + 1);
  };

  const picker = indicator === 'dots' || indicator === 'bars';
  const thumbnails = variant === 'gallery';
  const overlaid = thumbnails && indicator === 'counter';
  const row = picker || (indicator === 'counter' && !overlaid) || arrows;
  const side = variant === 'peek' ? (width - slideWidth) / 2 : 0;
  const pictures = new Map(slides.map((slide, i) => [keys[i]!, slide.props.thumbnail]));

  return (
    <View {...props} className={cn('w-full min-w-0 items-center gap-3', className)}>
      <View
        testID="carousel-viewport"
        className={cn('w-full', variant !== 'peek' && 'overflow-hidden rounded-xl')}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && start ? (
          <Animated.ScrollView
            ref={scroller as Ref<never>}
            testID="carousel-slides"
            horizontal
            role="group"
            aria-label={slidesLabel}
            showsHorizontalScrollIndicator={false}
            snapToInterval={interval}
            decelerationRate="fast"
            // One slide a swipe, however hard it is.
            disableIntervalMomentum
            nestedScrollEnabled
            scrollEventThrottle={16}
            {...(start && { contentOffset: start })}
            contentContainerStyle={{ paddingHorizontal: side }}
            onScroll={onScroll}
            onScrollBeginDrag={() => (dragged.current = true)}
            onMomentumScrollEnd={settle}
            onScrollEndDrag={(event) => {
              // Let go right on a slide, there is no coasting to wait for.
              const rest = event.nativeEvent.contentOffset.x % interval;
              if (Math.min(rest, interval - rest) < 1) settle(event);
            }}
            style={faded}
          >
            {entries.map((entry) => {
              const i = keys.indexOf(entry.key);
              const current = i === index;
              return (
                <Collapse
                  horizontal
                  key={entry.key}
                  open={entry.present}
                  appear={entry.fresh}
                  duration="base"
                  onOpened={() => entered(entry.key)}
                  onClosed={() => exited(entry.key)}
                >
                  <View style={{ paddingStart: i === 0 ? 0 : gap }}>
                    <CarouselSlideContext
                      value={{
                        type: variant,
                        width: slideWidth,
                        current: i === -1 ? false : current,
                        label: slideLabel(Math.max(i, 0) + 1, count),
                      }}
                    >
                      {variant === 'peek' ? (
                        // A press on a neighbour brings it over. The one shown
                        // has the same boxes around it, so that it keeps its
                        // state when it moves aside.
                        <Pressable
                          accessible={false}
                          onPress={current ? undefined : () => goTo(i)}
                          className="grow"
                        >
                          <View pointerEvents={current ? 'auto' : 'none'} className="grow">
                            {entry.item}
                          </View>
                        </Pressable>
                      ) : (
                        <View className="grow">
                          <View className="grow">{entry.item}</View>
                        </View>
                      )}
                    </CarouselSlideContext>
                  </View>
                </Collapse>
              );
            })}
          </Animated.ScrollView>
        ) : (
          <View className={variant === 'peek' ? 'h-50' : 'h-55'} />
        )}
        {overlaid && count > 0 ? (
          <View pointerEvents="none" className="absolute end-3 top-3">
            <Counter index={index} count={count} />
          </View>
        ) : null}
      </View>

      {row ? (
        // Nothing to move between, nothing to move with.
        <View className="w-full">
          <Collapse open={count > 1}>
            <View
              className={cn(
                'min-h-8 flex-row items-center gap-3',
                variant === 'single' && arrows ? 'justify-between' : 'justify-center',
              )}
            >
              {picker ? (
                <CarouselMarks
                  kind={indicator}
                  keys={keys}
                  index={index}
                  progress={progress}
                  label={pickerLabel}
                  goToLabel={goToLabel}
                  onPick={indicator === 'bars' || !arrows ? goTo : undefined}
                />
              ) : indicator === 'counter' && !overlaid ? (
                <Counter index={index} count={count} />
              ) : null}
              {arrows ? (
                <View className={cn('flex-row gap-2', variant === 'single' && 'ms-auto')}>
                  <IconButton
                    variant="secondary"
                    aria-label={previousLabel}
                    disabled={index === 0}
                    onPress={() => goTo(index - 1)}
                  >
                    <ChevronLeft />
                  </IconButton>
                  <IconButton
                    variant="secondary"
                    aria-label={nextLabel}
                    disabled={index >= count - 1}
                    onPress={() => goTo(index + 1)}
                  >
                    <ChevronRight />
                  </IconButton>
                </View>
              ) : null}
            </View>
          </Collapse>
        </View>
      ) : null}

      {thumbnails ? (
        <CarouselThumbnails
          keys={keys}
          pictures={pictures}
          index={index}
          label={pickerLabel}
          goToLabel={goToLabel}
          onPick={goTo}
        />
      ) : null}
    </View>
  );
}
