import { place } from './place';

const screen = { x: 0, y: 0, width: 800, height: 600 };
const base = {
  placement: 'bottom' as const,
  align: 'start' as const,
  sideOffset: 8,
  alignOffset: 0,
};
const edges = { top: 8, bottom: 592, left: 8, right: 792 };
const spot = (anchor: { x: number; y: number }, extra: object = {}) =>
  place({
    ...base,
    frame: { anchor: { ...anchor, width: 80, height: 40 }, screen },
    width: 200,
    height: 100,
    tallest: 400,
    chosen: null,
    edges,
    ...extra,
  });

test('opens on the asked side, lined up with the anchor', () => {
  expect(spot({ x: 100, y: 100 })).toMatchObject({
    side: 'bottom',
    position: { top: 148, left: 100 },
  });
});

test('goes to the other side where it does not fit, held by its far edge', () => {
  expect(spot({ x: 100, y: 540 })).toMatchObject({
    side: 'top',
    position: { bottom: 600 - 532, left: 100 },
  });
});

test('stays on screen at the edge, with the arrow still at its anchor', () => {
  const result = spot({ x: 700, y: 100 });
  expect(result.position.left).toBe(592);
  expect(result.arrow).toBe(148);
});

test('takes the middle of the screen with nothing to stand by', () => {
  const result = place({
    ...base,
    frame: { anchor: { x: 0, y: 0, width: 0, height: 0 }, screen },
    width: 200,
    height: 100,
    tallest: 400,
    chosen: null,
    edges,
  });
  expect(result.position).toEqual({ top: 250, left: 300 });
});
