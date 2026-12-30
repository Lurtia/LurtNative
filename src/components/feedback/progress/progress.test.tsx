import { render, screen } from '@testing-library/react-native';

import { ProgressBar } from './progress-bar';
import { ProgressCircle } from './progress-circle';
import { filledShare, figureText } from './value';

test('a bar tells its value, kept within its range', async () => {
  await render(<ProgressBar value={140} aria-label="Upload" />);

  const bar = screen.getByRole('progressbar', { name: 'Upload' });
  expect(bar).toHaveAccessibilityValue({ min: 0, max: 100, now: 100, text: '100%' });
});

test('a circle shows the figure and its caption', async () => {
  await render(<ProgressCircle value={25} caption="of 64 GB" aria-label="Storage" />);

  expect(screen.getByRole('progressbar', { name: 'Storage' })).toHaveAccessibilityValue({
    now: 25,
    text: '25%, of 64 GB',
  });
  expect(screen.getByText('25%', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('of 64 GB', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('writes figures', () => {
  expect(filledShare(5, 10, 10)).toBe(0);
  expect(figureText(12.3456, { end: 41.5, min: 0, max: 64, format: {}, locale: 'en-US' })).toBe(
    '12.3',
  );
});
