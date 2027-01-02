import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button';
import { Text } from '../../typography/text';
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger, type DrawerProps } from './drawer';

function Example(props: Omit<DrawerProps, 'children'>) {
  return (
    <Drawer {...props}>
      <DrawerTrigger render={<Button />}>Open</DrawerTrigger>
      <DrawerContent
        title="Settings"
        description="How it looks"
        actions={<DrawerClose render={<Button />}>Done</DrawerClose>}
      >
        <Text>Theme</Text>
      </DrawerContent>
    </Drawer>
  );
}

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test.each(['right', 'left', 'top', 'bottom'] as const)(
  'opens from the %s with its parts and closes from its footer',
  async (side) => {
    const onOpenChange = jest.fn();
    await render(<Example side={side} onOpenChange={onOpenChange} />);
    expect(screen.queryByText('Settings')).not.toBeOnTheScreen();

    await press('Open');
    expect(screen.getByRole('header', { name: 'Settings' })).toBeOnTheScreen();
    expect(screen.getByText('How it looks')).toBeOnTheScreen();
    expect(screen.getByText('Theme')).toBeOnTheScreen();

    await press('Done');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  },
);

test.each(['right', 'left', 'top', 'bottom'] as const)(
  'gives its other props to the panel from the %s, not to its title',
  async (side) => {
    await render(
      <Drawer open side={side}>
        <DrawerContent title="Settings" testID="settings" style={{ opacity: 0.5 }} />
      </Drawer>,
    );

    const panel = screen.getByTestId('settings', { includeHiddenElements: true });
    expect(panel).toHaveProp('role', 'dialog');
    expect(panel).toHaveStyle({ opacity: 0.5 });
  },
);

test('closes on a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen onOpenChange={onOpenChange} />);

  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));

  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test('can stay on a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Example defaultOpen disablePointerDismissal onOpenChange={onOpenChange} />);

  await fireEvent.press(screen.getByTestId('backdrop', { includeHiddenElements: true }));

  expect(onOpenChange).not.toHaveBeenCalled();
});
