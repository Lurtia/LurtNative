import { render, screen } from '@testing-library/react-native';

import { Text } from '../../typography/text';
import { Skeleton } from './skeleton';
import { SkeletonContent } from './skeleton-content';

function Example({ loading }: { loading: boolean }) {
  return (
    <SkeletonContent loading={loading} skeleton={<Skeleton testID="bone" />}>
      <Text>Ready</Text>
    </SkeletonContent>
  );
}

test('stands in for the content, hidden from screen readers, until it is there', async () => {
  const view = await render(<Example loading />);
  expect(screen.getByRole('progressbar', { name: 'Loading' })).toBeBusy();
  expect(screen.queryByTestId('bone')).not.toBeOnTheScreen();
  expect(screen.getByTestId('bone', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.queryByText('Ready')).not.toBeOnTheScreen();

  await view.rerender(<Example loading={false} />);

  expect(screen.getByText('Ready')).toBeOnTheScreen();
  expect(screen.queryByRole('progressbar')).not.toBeOnTheScreen();
});
