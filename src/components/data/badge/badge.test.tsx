import { render, screen } from '@testing-library/react-native';
import { Check } from 'lucide-react-native';

import { Badge } from './badge';

test('shows its label in the colours of its variant and tone', async () => {
  await render(
    <Badge testID="badge" variant="solid" tone="danger">
      Failed
    </Badge>,
  );

  expect(screen.getByTestId('badge').props.className).toContain('bg-danger');
  expect(screen.getByText('Failed').props.className).toContain('text-on-danger');
  expect(screen.queryByTestId('badge-dot')).not.toBeOnTheScreen();
});

test('joins a label made of several parts into one text', async () => {
  const count = 3;
  await render(<Badge>{count} new</Badge>);

  expect(screen.getByText('3 new')).toBeOnTheScreen();
});

test('shows a dot in the colour it is given, hidden from a screen reader', async () => {
  await render(<Badge dotColor="#7c3aed">Design</Badge>);

  const dot = screen.getByTestId('badge-dot', { includeHiddenElements: true });
  expect(dot).toHaveStyle({ backgroundColor: '#7c3aed' });
  expect(screen.queryByTestId('badge-dot')).not.toBeOnTheScreen();
});

test('takes text beside an icon', async () => {
  await render(
    <Badge>
      <Check />
      Done
    </Badge>,
  );

  expect(screen.getByText('Done')).toBeOnTheScreen();
});
