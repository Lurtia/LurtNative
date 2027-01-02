import { fireEvent, render, screen } from '@testing-library/react-native';

import { IconButton } from '../../forms/button';
import { AppBar, AppBarLargeTitle } from './app-bar';

test('names the screen with a header', async () => {
  await render(<AppBar title="Inbox" description="3 new" />);
  expect(screen.getByRole('header', { name: 'Inbox' })).toBeOnTheScreen();
  expect(screen.getByText('3 new')).toBeOnTheScreen();
});

test('goes back and holds its actions', async () => {
  const onBack = jest.fn();
  await render(
    <AppBar
      title="Message"
      onBack={onBack}
      backLabel="Back to inbox"
      actions={<IconButton aria-label="Archive">{null}</IconButton>}
    />,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'Back to inbox' }));
  expect(onBack).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('button', { name: 'Archive' })).toBeOnTheScreen();
});

test('leaves the header to the large title', async () => {
  const scroll = { offset: { get: () => 0 }, collapse: { get: () => 48 } };
  await render(
    <>
      <AppBar title="Inbox" large scroll={scroll as never} />
      <AppBarLargeTitle>Inbox</AppBarLargeTitle>
    </>,
  );
  expect(screen.getAllByRole('header', { name: 'Inbox' })).toHaveLength(1);
});
