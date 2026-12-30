import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { Button } from '../../forms/button';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSubmenu,
  MenuSubmenuTrigger,
  MenuTrigger,
} from './menu';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function Example({
  onRename,
  onOpenChange,
  onCheckedChange,
  onValueChange,
}: {
  onRename?: () => void;
  onOpenChange?: (open: boolean) => void;
  onCheckedChange?: (checked: boolean) => void;
  onValueChange?: (value: string) => void;
}) {
  return (
    <Menu onOpenChange={onOpenChange}>
      <MenuTrigger render={<Button />}>Actions</MenuTrigger>
      <MenuContent aria-label="Actions">
        <MenuItem onPress={onRename}>Rename</MenuItem>
        <MenuItem unavailable="Needs a connection" onPress={onRename}>
          Share
        </MenuItem>
        <MenuLinkItem href="https://example.com">Help</MenuLinkItem>
        <MenuCheckboxItem onCheckedChange={onCheckedChange}>Pinned</MenuCheckboxItem>
        <MenuRadioGroup aria-label="Sort" defaultValue="name" onValueChange={onValueChange}>
          <MenuRadioItem value="name">By name</MenuRadioItem>
          <MenuRadioItem value="date">By date</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSubmenu>
          <MenuSubmenuTrigger>Move to</MenuSubmenuTrigger>
          <MenuContent>
            <MenuItem>Archive</MenuItem>
          </MenuContent>
        </MenuSubmenu>
      </MenuContent>
    </Menu>
  );
}

const open = () => fireEvent.press(screen.getByRole('button', { name: 'Actions' }));

test('runs an item and closes', async () => {
  const onRename = jest.fn();
  const onOpenChange = jest.fn();
  await render(<Example onRename={onRename} onOpenChange={onOpenChange} />);
  await open();

  await fireEvent.press(screen.getByRole('menuitem', { name: 'Rename' }));
  await act(async () => jest.runAllTimers());

  expect(onOpenChange).toHaveBeenLastCalledWith(false);
  expect(onRename).toHaveBeenCalledTimes(1);
});

test('does not run what is unavailable, and says why', async () => {
  const onRename = jest.fn();
  await render(<Example onRename={onRename} />);
  await open();

  const share = screen.getByRole('menuitem', { name: 'Share' });
  expect(share).toBeDisabled();
  expect(share).toHaveProp('accessibilityHint', 'Needs a connection');
  await fireEvent.press(share);

  expect(onRename).not.toHaveBeenCalled();
});

test('follows a link', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<Example />);
  await open();

  await fireEvent.press(screen.getByRole('link', { name: 'Help' }));
  await act(async () => jest.runAllTimers());

  expect(openURL).toHaveBeenCalledWith('https://example.com');
});

test('switches a checkbox item and a radio item without closing', async () => {
  const onCheckedChange = jest.fn();
  const onValueChange = jest.fn();
  const onOpenChange = jest.fn();
  await render(
    <Example
      onCheckedChange={onCheckedChange}
      onValueChange={onValueChange}
      onOpenChange={onOpenChange}
    />,
  );
  await open();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Pinned' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'By date' }));

  expect(onCheckedChange).toHaveBeenCalledWith(true);
  expect(onValueChange).toHaveBeenCalledWith('date');
  expect(screen.getByRole('checkbox', { name: 'Pinned' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'By date' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'By name' })).not.toBeChecked();
  expect(onOpenChange).toHaveBeenCalledTimes(1);
});

test('opens a submenu in place', async () => {
  await render(<Example />);
  await open();
  expect(screen.queryByText('Archive')).not.toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('menuitem', { name: 'Move to' }));

  expect(screen.getByRole('menuitem', { name: 'Move to' })).toBeExpanded();
  expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeOnTheScreen();
});
