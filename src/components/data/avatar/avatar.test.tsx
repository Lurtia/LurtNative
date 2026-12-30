import { fireEvent, render, screen } from '@testing-library/react-native';

import { Avatar } from './avatar';
import { AvatarGroup } from './avatar-group';

test('is an image with its name and status', async () => {
  await render(<Avatar alt="Anna Kowalska" initials="AK" status />);

  expect(screen.getByRole('image', { name: 'Anna Kowalska, Online' })).toBeOnTheScreen();
});

test('does not read its initials where the name is written beside it', async () => {
  await render(<Avatar initials="AK" />);

  expect(screen.queryByRole('image')).not.toBeOnTheScreen();
  expect(screen.queryByText('AK')).not.toBeOnTheScreen();
  expect(screen.getByText('AK', { includeHiddenElements: true })).toBeOnTheScreen();
});

test('reads its initials in a group, which nothing else names', async () => {
  await render(
    <AvatarGroup aria-label="Members">
      <Avatar key="a" initials="AK" />
      <Avatar key="b" initials="+5" alt="5 more" />
    </AvatarGroup>,
  );

  expect(screen.getByRole('image', { name: 'AK' })).toBeOnTheScreen();
  expect(screen.getByRole('image', { name: '5 more' })).toBeOnTheScreen();
});

test('loads its picture over the initials', async () => {
  const onLoad = jest.fn();
  await render(<Avatar src="https://example.com/a.jpg" initials="AK" imageProps={{ onLoad }} />);

  const image = screen.getByTestId('avatar-image', { includeHiddenElements: true });
  expect(image.props.source).toEqual({ uri: 'https://example.com/a.jpg' });
  await fireEvent(image, 'load', {});

  expect(onLoad).toHaveBeenCalled();
});

test('keeps the picture it has while the next one loads', async () => {
  const view = await render(<Avatar src="https://example.com/a.jpg" />);
  await fireEvent(screen.getByTestId('avatar-image', { includeHiddenElements: true }), 'load', {});

  await view.rerender(<Avatar src="https://example.com/b.jpg" />);

  expect(screen.getAllByTestId('avatar-image', { includeHiddenElements: true })).toHaveLength(2);
});

test('drops the picture of the one before when the next one fails', async () => {
  const images = () => screen.queryAllByTestId('avatar-image', { includeHiddenElements: true });
  const view = await render(<Avatar initials="AK" src="https://example.com/anna.jpg" />);
  await fireEvent(images()[0]!, 'load', {});

  await view.rerender(<Avatar initials="MN" src="https://example.com/marek.jpg" />);
  await fireEvent(images()[1]!, 'error', {});

  expect(images().map((image) => image.props.source.uri)).toEqual([
    'https://example.com/marek.jpg',
  ]);
});
