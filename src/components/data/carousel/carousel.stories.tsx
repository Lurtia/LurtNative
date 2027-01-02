import type { Meta, StoryObj } from '@storybook/react-native';
import { Image as ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useColor } from '../../../theme/use-theme';
import { Button } from '../../forms/button';
import { Carousel, type CarouselProps } from './carousel';
import { CarouselSlide } from './carousel-slide';

const fills = [
  'bg-accent-soft',
  'bg-success-soft',
  'bg-warning-soft',
  'bg-danger-soft',
  'bg-info-soft',
];

/** A placeholder picture. */
function Picture({ size = 32 }: { size?: number }) {
  return (
    <View className="absolute inset-0 items-center justify-center">
      <ImageIcon size={size} color={useColor('text-muted')} />
    </View>
  );
}

const slides = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <CarouselSlide
      key={index}
      caption={`Slide ${index + 1}`}
      className={fills[index % fills.length]}
      thumbnail={<Picture size={24} />}
    >
      <Picture />
    </CarouselSlide>
  ));

const meta = {
  title: 'Data/Carousel',
  component: Carousel,
  args: { variant: 'single' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['single', 'peek', 'gallery'] },
    indicator: { control: 'inline-radio', options: ['dots', 'bars', 'counter', 'none'] },
    arrows: { control: 'boolean' },
  },
  render: (args) => (
    <Carousel aria-label="Highlights" {...args}>
      {slides(5)}
    </Carousel>
  ),
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Peek: Story = { args: { variant: 'peek', defaultValue: 1 } };
export const Gallery: Story = { args: { variant: 'gallery', defaultValue: 1 } };

function Changing(props: CarouselProps) {
  const [count, setCount] = useState(3);
  const [value, setValue] = useState(0);
  return (
    <View className="gap-3">
      <Carousel aria-label="Highlights" {...props} value={value} onValueChange={setValue}>
        {slides(count)}
      </Carousel>
      <View className="flex-row flex-wrap gap-2">
        <Button variant="outline" onPress={() => setCount(count + 1)}>
          Add slide
        </Button>
        <Button variant="outline" onPress={() => setCount(Math.max(1, count - 1))}>
          Remove slide
        </Button>
        <Button variant="outline" onPress={() => setValue(2)}>
          Show the third
        </Button>
      </View>
    </View>
  );
}

/** Slides join and leave, and the slide shown is set from outside. */
export const Motion: Story = { render: (args) => <Changing {...args} /> };
