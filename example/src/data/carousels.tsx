import { Button, Carousel, CarouselSlide, useColor } from '@lurtia/lurt-native';
import { Image as ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Demo, Row } from './demo';

const fills = [
  'bg-accent-soft',
  'bg-success-soft',
  'bg-warning-soft',
  'bg-danger-soft',
  'bg-info-soft',
];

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

export function Carousels() {
  const [count, setCount] = useState(3);
  return (
    <>
      <Demo title="Single">
        <Carousel aria-label="Highlights">{slides(count)}</Carousel>
        <Row>
          <Button size="md" variant="secondary" onPress={() => setCount(count + 1)}>
            Add slide
          </Button>
          <Button size="md" variant="secondary" onPress={() => setCount(Math.max(1, count - 1))}>
            Remove slide
          </Button>
        </Row>
      </Demo>
      <Demo title="Peek">
        <Carousel aria-label="Offers" variant="peek" defaultValue={1}>
          {slides(5)}
        </Carousel>
      </Demo>
      <Demo title="Gallery">
        <Carousel aria-label="Photos" variant="gallery">
          {slides(8)}
        </Carousel>
      </Demo>
    </>
  );
}
