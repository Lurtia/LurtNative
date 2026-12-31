import { act, renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { useSheetOnPhones } from './sheet-on-phones';

const turn = (width: number) =>
  act(() => Dimensions.set({ window: { width, height: 800, scale: 2, fontScale: 1 } }));

test('keeps an open popup what it opened as, when the window is turned', async () => {
  await turn(390);
  const { result, rerender } = await renderHook(
    ({ open }: { open: boolean }) => useSheetOnPhones(true, open),
    { initialProps: { open: false } },
  );
  expect(result.current).toBe(true);
  await turn(800);
  expect(result.current).toBe(false);
  await turn(390);

  await rerender({ open: true });
  await turn(800);
  expect(result.current).toBe(true);
  // And on its way out.
  await rerender({ open: false });
  expect(result.current).toBe(true);
  // The next time it opens as the window then asks.
  await rerender({ open: true });
  expect(result.current).toBe(false);
});
