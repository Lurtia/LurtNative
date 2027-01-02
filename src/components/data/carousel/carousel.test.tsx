import { fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, type ReactElement } from 'react';
import { AccessibilityInfo, Text } from 'react-native';

import { Carousel } from './carousel';
import { CarouselSlide } from './carousel-slide';

const slides = ['One', 'Two', 'Three'].map((name) => (
  <CarouselSlide key={name} caption={name}>
    <Text>{`${name} slide`}</Text>
  </CarouselSlide>
));

/** The slides are drawn once their width is known. */
async function show(carousel: ReactElement) {
  await render(carousel);
  await fireEvent(screen.getByTestId('carousel-viewport'), 'layout', {
    nativeEvent: { layout: { width: 320, height: 220 } },
  });
}

test('moves with the arrows, which stop at the ends, and says where it is', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  const onValueChange = jest.fn();
  await show(
    <Carousel aria-label="Highlights" onValueChange={onValueChange}>
      {slides}
    </Carousel>,
  );

  expect(screen.getByRole('button', { name: 'Previous slide' })).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Next slide' }));
  expect(onValueChange).toHaveBeenLastCalledWith(1);
  expect(announce).toHaveBeenLastCalledWith('2 of 3');
  await fireEvent.press(screen.getByRole('button', { name: 'Next slide' }));
  expect(screen.getByRole('button', { name: 'Next slide' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Previous slide' })).toBeEnabled();
});

test('picks a slide with bars', async () => {
  const onValueChange = jest.fn();
  await show(
    <Carousel variant="peek" onValueChange={onValueChange}>
      {slides}
    </Carousel>,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Go to slide 3' }));
  expect(onValueChange).toHaveBeenCalledWith(2);
  expect(screen.getByRole('button', { name: 'Go to slide 3' })).toBeSelected();
});

test('reports the slide a swipe ends on, and only after a swipe', async () => {
  const onValueChange = jest.fn();
  await show(<Carousel onValueChange={onValueChange}>{slides}</Carousel>);
  const scroller = screen.getByTestId('carousel-slides');
  const end = { nativeEvent: { contentOffset: { x: 332, y: 0 } } };

  await fireEvent(scroller, 'momentumScrollEnd', end);
  expect(onValueChange).not.toHaveBeenCalled();
  await fireEvent(scroller, 'scrollBeginDrag');
  await fireEvent(scroller, 'momentumScrollEnd', end);
  expect(onValueChange).toHaveBeenCalledWith(1);
});

test('counts in a gallery and picks by thumbnail', async () => {
  await show(<Carousel variant="gallery">{slides}</Carousel>);

  expect(screen.getByText('1 / 3', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Go to slide 2' }));
  expect(screen.getByText('2 / 3', { includeHiddenElements: true })).toBeTruthy();
});

test('keeps the contents of the slides as the one shown changes in peek', async () => {
  const gone = jest.fn();
  function Probe() {
    useEffect(() => gone, []);
    return <Text>Probe</Text>;
  }
  const carousel = (value: number) => (
    <Carousel variant="peek" value={value}>
      {['One', 'Two', 'Three'].map((name) => (
        <CarouselSlide key={name}>
          <Probe />
        </CarouselSlide>
      ))}
    </Carousel>
  );
  const view = await render(carousel(0));
  await fireEvent(screen.getByTestId('carousel-viewport'), 'layout', {
    nativeEvent: { layout: { width: 320, height: 220 } },
  });

  await view.rerender(carousel(1));

  expect(gone).not.toHaveBeenCalled();
});
