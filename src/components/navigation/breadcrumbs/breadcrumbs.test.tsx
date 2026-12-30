import { fireEvent, render, screen } from '@testing-library/react-native';

import { Breadcrumb, Breadcrumbs } from './breadcrumbs';

function Trail({ onHome, deep = true }: { onHome?: () => void; deep?: boolean }) {
  return (
    <Breadcrumbs>
      <Breadcrumb key="home" onPress={onHome}>
        Home
      </Breadcrumb>
      {deep ? (
        <Breadcrumb key="files" current>
          Files
        </Breadcrumb>
      ) : null}
    </Breadcrumbs>
  );
}

test('goes back through a crumb and marks the current one', async () => {
  const onHome = jest.fn();
  await render(<Trail onHome={onHome} />);
  expect(screen.getByLabelText('Breadcrumb')).toBeOnTheScreen();
  expect(screen.getByText('Files')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('link', { name: 'Home' }));

  expect(onHome).toHaveBeenCalled();
  expect(screen.queryByRole('link', { name: 'Files' })).toBeNull();
});

test('follows the trail it is given', async () => {
  const view = await render(<Trail />);
  await view.rerender(<Trail deep={false} />);
  expect(screen.queryByText('Files')).toBeNull();
});
