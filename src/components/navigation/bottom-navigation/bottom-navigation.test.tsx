import { fireEvent, render, screen } from '@testing-library/react-native';
import { Folder, House, Plus } from 'lucide-react-native';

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

const tab = (name: string) => screen.getByRole('tab', { name });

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
