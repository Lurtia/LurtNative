import { render, screen, userEvent } from '@testing-library/react-native';

import { Checkbox } from '../components/forms/checkbox';
import { Radio, RadioGroup } from '../components/forms/radio';
import { Segment, SegmentedControl } from '../components/navigation/segmented-control';

jest.unmock('./native-roles');

// The preset runs as iOS does.
test('on iOS a choice is a button, so that it is something to press', async () => {
  await render(
    <>
      <SegmentedControl aria-label="View" defaultValue="list">
        <Segment value="list">List</Segment>
        <Segment value="board">Board</Segment>
      </SegmentedControl>
      <RadioGroup aria-label="Plan">
        <Radio value="free" label="Free" />
      </RadioGroup>
      <Checkbox label="Done" />
    </>,
  );
  const user = userEvent.setup();

  expect(screen.getByRole('button', { name: 'List' })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Board' })).not.toBeSelected();
  expect(screen.getByRole('button', { name: 'Free' })).not.toBeSelected();
  await user.press(screen.getByRole('button', { name: 'Free' }));
  expect(screen.getByRole('button', { name: 'Free' })).toBeSelected();

  const box = () => screen.getByRole('button', { name: 'Done' });
  expect(box()).toHaveProp('accessibilityState', { checked: false, disabled: false });
  await user.press(box());
  expect(box()).toHaveProp('accessibilityState', { checked: true, disabled: false });
});
