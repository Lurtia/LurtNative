import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Camera, Folder, House, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

import {
  BottomNavigation,
  BottomNavigationAction,
  BottomNavigationItem,
  type BottomNavigationProps,
} from './bottom-navigation';

function Example(props: Omit<BottomNavigationProps, 'children'>) {
  return (
    <BottomNavigation {...props}>
      <BottomNavigationItem key="home" icon={<House />}>
        Home
      </BottomNavigationItem>
      <BottomNavigationItem key="files" icon={<Folder />} value="files">
        Projects
      </BottomNavigationItem>
    </BottomNavigation>
  );
}

const tab = (name: string) => screen.getByRole('button', { name });

test.each(['tiles', 'dock', 'line'] as const)(
  'selects a destination in the %s bar',
  async (variant) => {
    const onValueChange = jest.fn();
    await render(<Example variant={variant} defaultValue="Home" onValueChange={onValueChange} />);
    expect(tab('Home')).toBeSelected();

    await fireEvent.press(tab('Projects'));

    expect(onValueChange).toHaveBeenCalledWith('files');
    expect(tab('Projects')).toBeSelected();
    expect(tab('Home')).not.toBeSelected();
  },
);

test('says nothing when the current destination is pressed again', async () => {
  const onValueChange = jest.fn();
  await render(<Example defaultValue="Home" onValueChange={onValueChange} />);
  await fireEvent.press(tab('Home'));
  expect(onValueChange).not.toHaveBeenCalled();
});

test('follows its caller', async () => {
  const view = await render(<Example value="Home" />);
  await fireEvent.press(tab('Projects'));
  expect(tab('Home')).toBeSelected();

  await view.rerender(<Example value="files" />);
  expect(tab('Projects')).toBeSelected();
});

test('has its action beside the destinations', async () => {
  const onPress = jest.fn();
  await render(
    <Example
      action={
        <BottomNavigationAction aria-label="New task" onPress={onPress}>
          <Plus />
        </BottomNavigationAction>
      }
    />,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'New task' }));

  expect(onPress).toHaveBeenCalled();
});

/** The selection moves a frame after the removal. */
const nextFrame = () =>
  act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

function Changing({
  more,
  onValueChange,
}: {
  more: boolean;
  onValueChange: (next: string) => void;
}) {
  const [page, setPage] = useState('Home');
  return (
    <BottomNavigation
      value={page}
      onValueChange={(next) => {
        onValueChange(next);
        setPage(next);
      }}
    >
      <BottomNavigationItem key="home" icon={<House />}>
        Home
      </BottomNavigationItem>
      <BottomNavigationItem key="files" icon={<Folder />}>
        Projects
      </BottomNavigationItem>
      {more ? (
        <BottomNavigationItem key="profile" icon={<House />}>
          Profile
        </BottomNavigationItem>
      ) : null}
    </BottomNavigation>
  );
}

test('moves to the destination before when the current one is hidden', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Changing more onValueChange={onValueChange} />);
  for (const [index, name] of ['Home', 'Projects', 'Profile'].entries()) {
    await fireEvent(tab(name).parent!, 'layout', {
      nativeEvent: { layout: { x: index * 82, y: 0, width: 80, height: 60 } },
    });
  }
  await fireEvent.press(tab('Profile'));

  await view.rerender(<Changing more={false} onValueChange={onValueChange} />);
  await nextFrame();

  expect(onValueChange).toHaveBeenLastCalledWith('Projects');
  expect(tab('Projects')).toBeSelected();
  const indicator = screen.getByTestId('bottom-navigation-indicator', {
    includeHiddenElements: true,
  });
  expect(indicator).toHaveStyle({
    opacity: 1,
    transform: [{ translateX: 82 }, { translateY: 0 }],
  });
});

test('selects no other destination while none was the current one', async () => {
  const onValueChange = jest.fn();
  const view = await render(<Example value="" onValueChange={onValueChange} />);
  await view.rerender(<Example value="settings" onValueChange={onValueChange} />);
  await nextFrame();
  expect(onValueChange).not.toHaveBeenCalled();
});

const action = (name: string) => (
  <BottomNavigationAction aria-label={name}>
    {name === 'New task' ? <Plus testID="plus" /> : <Camera testID="camera" />}
  </BottomNavigationAction>
);
const icon = (id: string) => screen.queryByTestId(id, { includeHiddenElements: true });

test('lets the old icon of the action leave before the new one comes', async () => {
  const done: (() => void)[] = [];
  const spy = jest.spyOn(Reanimated, 'withTiming').mockImplementation((to, _config, callback) => {
    if (callback) done.push(() => callback(true));
    return to;
  });
  const view = await render(<Example action={action('New task')} />);

  await view.rerender(<Example action={action('Take a photo')} />);
  expect(screen.getByRole('button', { name: 'Take a photo' })).toBeOnTheScreen();
  expect(icon('plus')).toBeOnTheScreen();
  expect(icon('camera')).not.toBeOnTheScreen();

  await act(() => done.forEach((finish) => finish()));
  expect(icon('camera')).toBeOnTheScreen();
  expect(icon('plus')).not.toBeOnTheScreen();
  spy.mockRestore();
});

test('draws a label with a value in it and stays selected when the value changes', async () => {
  function Inbox({ count }: { count: number }) {
    return (
      <BottomNavigation>
        <BottomNavigationItem key="home" icon={<House />}>
          Home
        </BottomNavigationItem>
        <BottomNavigationItem key="inbox" icon={<Folder />}>
          Inbox {count}
        </BottomNavigationItem>
      </BottomNavigation>
    );
  }
  const view = await render(<Inbox count={3} />);
  await fireEvent.press(tab('Inbox 3'));

  await view.rerender(<Inbox count={4} />);

  expect(tab('Inbox 4')).toBeSelected();
  expect(tab('Home')).not.toBeSelected();
});

test('draws a label made of text and an element', async () => {
  await render(
    <BottomNavigation>
      <BottomNavigationItem key="inbox" value="inbox" icon={<Folder />}>
        Inbox <Text>3</Text>
      </BottomNavigationItem>
    </BottomNavigation>,
  );

  expect(screen.getAllByText('Inbox ').length).toBeGreaterThan(0);
  expect(screen.getByText('3')).toBeOnTheScreen();
});

test('tells icon-only destinations apart by their names', async () => {
  await render(
    <BottomNavigation variant="dock">
      <BottomNavigationItem aria-label="Home" icon={<House />} />
      <BottomNavigationItem aria-label="Files" icon={<Folder />} />
    </BottomNavigation>,
  );

  await fireEvent.press(tab('Home'));

  expect(tab('Home')).toBeSelected();
  expect(tab('Files')).not.toBeSelected();
});
