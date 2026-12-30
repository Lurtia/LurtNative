import { fireEvent, render, screen } from '@testing-library/react-native';

import { EditableTitle } from './editable-title';

const field = () => screen.getByLabelText('Title');

test('is a header named "Title" that holds its title', async () => {
  await render(<EditableTitle defaultValue="Release notes" />);

  expect(field().props.value).toBe('Release notes');
  expect(field().props.accessibilityRole).toBe('header');
});

test('saves once, trimmed and on one line', async () => {
  const onValueChange = jest.fn();
  await render(<EditableTitle defaultValue="Release notes" onValueChange={onValueChange} />);

  await fireEvent.changeText(field(), '  Change\nlog ');
  expect(onValueChange).not.toHaveBeenCalled();
  await fireEvent(field(), 'submitEditing');
  await fireEvent(field(), 'blur');

  expect(onValueChange.mock.calls).toEqual([['Change log']]);
  expect(field().props.value).toBe('Change log');
});

test('keeps the old title when emptied, and saves one removed while edited', async () => {
  const onValueChange = jest.fn();
  const view = await render(
    <EditableTitle defaultValue="Release notes" onValueChange={onValueChange} />,
  );

  await fireEvent.changeText(field(), '   ');
  await fireEvent(field(), 'blur');
  expect(field().props.value).toBe('Release notes');

  await fireEvent.changeText(field(), 'Draft');
  await view.unmount();
  expect(onValueChange.mock.calls).toEqual([['Draft']]);
});

test('is not edited when read-only', async () => {
  await render(<EditableTitle defaultValue="Release notes" readOnly />);

  expect(field().props.editable).toBe(false);
});
