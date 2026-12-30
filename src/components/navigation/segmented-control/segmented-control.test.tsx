import { fireEvent, render, screen } from '@testing-library/react-native';
import { List } from 'lucide-react-native';
import { Text } from 'react-native';

import { Segment, SegmentedControl, type SegmentedControlProps } from './segmented-control';

function Example(props: Omit<SegmentedControlProps, 'children'>) {
  return (
    <SegmentedControl aria-label="Range" {...props}>
      <Segment value="day">Day</Segment>
      <Segment value="week">Week</Segment>
      <Segment value="list" icon={<List />} aria-label="List" />
    </SegmentedControl>
  );
}

const radio = (name: string) => screen.getByRole('radio', { name });

test('checks the default segment and another on a press', async () => {
  const onValueChange = jest.fn();
  await render(<Example defaultValue="day" onValueChange={onValueChange} />);
  expect(radio('Day')).toBeChecked();
  expect(radio('Week')).not.toBeChecked();

  await fireEvent.press(radio('Week'));

  expect(onValueChange).toHaveBeenCalledWith('week');
  expect(radio('Week')).toBeChecked();
  expect(radio('Day')).not.toBeChecked();
});

test('says nothing when the checked segment is pressed again', async () => {
  const onValueChange = jest.fn();
  await render(<Example defaultValue="day" onValueChange={onValueChange} />);
  await fireEvent.press(radio('Day'));
  expect(onValueChange).not.toHaveBeenCalled();
});

test('follows its caller', async () => {
  const view = await render(<Example value="day" />);
  await fireEvent.press(radio('Week'));
  expect(radio('Day')).toBeChecked();

  await view.rerender(<Example value="list" />);
  expect(radio('List')).toBeChecked();
});

test('disables every segment at once', async () => {
  const onValueChange = jest.fn();
  await render(<Example disabled onValueChange={onValueChange} />);

  expect(radio('Week')).toBeDisabled();
  await fireEvent.press(radio('Week'));
  expect(onValueChange).not.toHaveBeenCalled();
});

test('draws a label put together from text and elements', async () => {
  await render(
    <SegmentedControl aria-label="Folders" defaultValue="inbox">
      <Segment value="inbox">
        Inbox <Text>3</Text>
      </Segment>
      <Segment value="sent">Sent {12}</Segment>
    </SegmentedControl>,
  );

  expect(screen.getByText('Inbox ')).toBeOnTheScreen();
  expect(screen.getByText('3')).toBeOnTheScreen();
  expect(radio('Sent 12')).toBeOnTheScreen();
});
