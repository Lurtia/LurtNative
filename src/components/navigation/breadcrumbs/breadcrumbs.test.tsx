import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { durations } from '../../../theme/tokens';
import { Breadcrumb, Breadcrumbs } from './breadcrumbs';

afterEach(() => jest.restoreAllMocks());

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

const size = (width: number, height = 40) => ({
  nativeEvent: { layout: { x: 0, y: 0, width, height } },
});

function Path({ pages }: { pages: string[] }) {
  return (
    <Breadcrumbs>
      {pages.map((page) => (
        <Breadcrumb key={page}>{page}</Breadcrumb>
      ))}
    </Breadcrumbs>
  );
}

test('widens before a new crumb fades in', async () => {
  const reanimated = jest.requireMock('react-native-reanimated');
  const entering = jest.spyOn(reanimated.FadeIn, 'delay');
  const held = jest.spyOn(reanimated, 'withDelay');
  const view = await render(<Path pages={['Home']} />);
  await fireEvent(screen.getByTestId('trail-crumbs'), 'layout', size(80));

  await view.rerender(<Path pages={['Home', 'Files']} />);
  await fireEvent(screen.getByTestId('trail-crumbs'), 'layout', size(160));

  expect(entering).toHaveBeenLastCalledWith(durations.base);
  expect(held).not.toHaveBeenCalled();
});

test('fades a crumb out before the trail closes over it', async () => {
  const reanimated = jest.requireMock('react-native-reanimated');
  const held = jest.spyOn(reanimated, 'withDelay');
  const view = await render(<Path pages={['Home', 'Files']} />);
  await fireEvent(screen.getByTestId('trail-crumbs'), 'layout', size(160));

  await view.rerender(<Path pages={['Home']} />);
  await fireEvent(screen.getByTestId('trail-crumbs'), 'layout', size(80));

  expect(held).toHaveBeenCalledWith(durations.fast, 80, expect.anything());
});

test('brings in a replacement once the old crumb is gone and the trail has its size', async () => {
  const reanimated = jest.requireMock('react-native-reanimated');
  const entering = jest.spyOn(reanimated.FadeIn, 'delay');
  const view = await render(<Path pages={['Home', 'Files']} />);

  await view.rerender(<Path pages={['Home', 'Photos']} />);

  expect(entering).toHaveBeenLastCalledWith(durations.fast + durations.base);
});

test('waits for no change of size under reduced motion', async () => {
  const reanimated = jest.requireMock('react-native-reanimated');
  jest.spyOn(reanimated, 'useReducedMotion').mockReturnValue(true);
  const entering = jest.spyOn(reanimated.FadeIn, 'delay');
  const view = await render(<Path pages={['Home']} />);

  await view.rerender(<Path pages={['Home', 'Files']} />);

  expect(entering).toHaveBeenLastCalledWith(0);
});

test('draws a label put together from text and values or elements', async () => {
  const id = 42;
  await render(
    <Breadcrumbs>
      <Breadcrumb key="order" onPress={() => {}}>
        Order {id}
      </Breadcrumb>
      <Breadcrumb key="items">
        Items <Text>3</Text>
      </Breadcrumb>
    </Breadcrumbs>,
  );

  expect(screen.getByRole('link', { name: 'Order 42' })).toBeOnTheScreen();
  expect(screen.getByText('Items ')).toBeOnTheScreen();
  expect(screen.getByText('3')).toBeOnTheScreen();
});
