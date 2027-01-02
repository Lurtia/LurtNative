import { createContext, useContext, type ComponentRef, type ReactNode, type Ref } from 'react';
import { View, type ViewProps } from 'react-native';

import { cn } from '../../../lib/cn';
import { plainText } from '../../../lib/plain-text';
import { Text } from '../../typography/text';

/** One slide at a time, one with its neighbours in view, or one with thumbnails. */
export type CarouselVariant = 'single' | 'peek' | 'gallery';

export const CarouselSlideContext = createContext<{
  type: CarouselVariant;
  width: number;
  current: boolean;
  label: string;
} | null>(null);

export interface CarouselSlideProps extends ViewProps {
  /** Added to the slide's own classes. */
  className?: string;
  /** A short line on a pill over the bottom of the slide. */
  caption?: ReactNode;
  /** What stands for the slide among the thumbnails of a gallery, such as an image. */
  thumbnail?: ReactNode;
  children?: ReactNode;
  ref?: Ref<ComponentRef<typeof View>>;
}

/**
 * One slide of a `Carousel`: put it straight inside one and give it a `key`. It
 * is 220 high (200 in `peek`) unless `className` says otherwise, and named "2 of
 * 5" unless it is given an `aria-label`.
 */
export function CarouselSlide({
  className,
  caption,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the carousel reads it
  thumbnail: _thumbnail,
  style,
  children,
  ...props
}: CarouselSlideProps) {
  const slide = useContext(CarouselSlideContext);
  if (!slide) throw new Error('CarouselSlide must be inside a Carousel');
  const text = plainText(caption);

  return (
    <View
      aria-label={slide.label}
      // Those out of view are not read.
      aria-hidden={!slide.current}
      accessibilityElementsHidden={!slide.current}
      importantForAccessibility={slide.current ? 'auto' : 'no-hide-descendants'}
      {...props}
      className={cn(
        'grow overflow-hidden rounded-xl bg-row',
        slide.type === 'peek' ? 'min-h-50' : 'min-h-55',
        className,
      )}
      style={[{ width: slide.width }, style]}
    >
      {children}
      {caption ? (
        <View pointerEvents="none" className="absolute start-4 end-4 bottom-4 flex-row">
          {text !== undefined ? (
            <View className="min-h-8 shrink justify-center rounded-control bg-surface-raised px-3.5 py-1">
              <Text size="md" weight="semibold">
                {text}
              </Text>
            </View>
          ) : (
            caption
          )}
        </View>
      ) : null}
    </View>
  );
}
