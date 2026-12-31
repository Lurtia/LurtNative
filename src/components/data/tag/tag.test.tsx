import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ChoiceChip } from './choice-chip';
import { initialsOf, PersonTag } from './person-tag';
import { Tag } from './tag';
import { TagGroup } from './tag-group';

test('removes itself from its X', async () => {
  const onOpenChange = jest.fn();
  await render(<Tag onOpenChange={onOpenChange}>Design</Tag>);

  await fireEvent.press(screen.getByRole('button', { name: 'Remove Design' }));
  await act(async () => {});

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(screen.queryByText('Design')).not.toBeOnTheScreen();
});

test('stays while its caller keeps it open', async () => {
  await render(<Tag open>Design</Tag>);

  await fireEvent.press(screen.getByRole('button', { name: 'Remove Design' }));

  expect(screen.getByText('Design')).toBeOnTheScreen();
});

test('has no X when it cannot be removed, and a dead one when disabled', async () => {
  const onOpenChange = jest.fn();
  await render(
    <>
      <Tag removable={false}>Fixed</Tag>
      <Tag disabled onOpenChange={onOpenChange}>
        Off
      </Tag>
    </>,
  );

  expect(screen.queryByRole('button', { name: 'Remove Fixed' })).not.toBeOnTheScreen();
  const off = screen.getByRole('button', { name: 'Remove Off' });
  await fireEvent.press(off);

  expect(off).toBeDisabled();
  expect(onOpenChange).not.toHaveBeenCalled();
});

test('leaves a group for good, and can come back', async () => {
  const tags = (keys: string[]) => (
    <TagGroup aria-label="Teams">
      {keys.map((key) => (
        <Tag key={key}>{key}</Tag>
      ))}
    </TagGroup>
  );
  const view = await render(tags(['Design', 'Sales']));

  await fireEvent.press(screen.getByRole('button', { name: 'Remove Design' }));
  expect(screen.queryByText('Design')).not.toBeOnTheScreen();
  expect(screen.getByText('Sales')).toBeOnTheScreen();

  await view.rerender(tags(['Sales']));
  await view.rerender(tags(['Design', 'Sales']));
  expect(screen.getByText('Design')).toBeOnTheScreen();
});

test('names a person with their initials in the avatar', async () => {
  await render(<PersonTag name="Anna Maria Kowalska" />);

  expect(screen.getByRole('button', { name: 'Remove Anna Maria Kowalska' })).toBeOnTheScreen();
  expect(screen.getByText('AK', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(initialsOf('julia')).toBe('J');
});

test('toggles a choice chip', async () => {
  const onPressedChange = jest.fn();
  await render(<ChoiceChip onPressedChange={onPressedChange}>Open</ChoiceChip>);
  const chip = screen.getByRole('button', { name: 'Open' });
  expect(chip).not.toBeSelected();

  await fireEvent.press(chip);

  expect(onPressedChange).toHaveBeenCalledWith(true);
  expect(chip).toBeSelected();
});

test('counts the room around a removable tag as its X, in every box that cuts it', async () => {
  await render(
    <TagGroup aria-label="Labels">
      <Tag key="design">Design</Tag>
    </TagGroup>,
  );
  const reach = { top: 10, bottom: 10, right: 11 };
  const slopped: unknown[] = [];
  for (
    let node = screen.getByRole('button', { name: 'Remove Design' }).parent;
    node;
    node = node.parent
  ) {
    if (node.props.hitSlop) slopped.push(node.props.hitSlop);
  }
  // The pill, its place in the row, the row and the box that follows its height.
  expect(slopped.length).toBeGreaterThanOrEqual(4);
  for (const slop of slopped) expect(slop).toEqual(reach);
});
