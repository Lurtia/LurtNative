import { render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { EmptyState } from './empty-state';

test('shows its title as a header, its description and action', async () => {
  await render(
    <EmptyState
      title="No documents"
      description="Add the first one."
      action={<Button>Add</Button>}
    />,
  );

  expect(screen.getByRole('header', { name: 'No documents' })).toBeOnTheScreen();
  expect(screen.getByText('Add the first one.')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Add' })).toBeOnTheScreen();
});
