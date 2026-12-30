import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Collapse } from './collapse';

const settle = () => act(async () => jest.runAllTimers());

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const hidden = { includeHiddenElements: true };

test('keeps what it showed while it closes, then lets it go', async () => {
  const onClosed = jest.fn();
  const { rerender } = await render(
    <Collapse open onClosed={onClosed}>
      <Text>Message</Text>
    </Collapse>,
  );

  await rerender(<Collapse open={false} onClosed={onClosed} />);
  expect(screen.queryByText('Message')).not.toBeOnTheScreen();
  expect(screen.getByText('Message', hidden)).toBeOnTheScreen();

  await settle();
  expect(screen.queryByText('Message', hidden)).not.toBeOnTheScreen();
  expect(onClosed).toHaveBeenCalledTimes(1);
});

test('goes on changing what stays mounted while closed', async () => {
  const { rerender } = await render(
    <Collapse open={false} keepMounted>
      <Text>Before</Text>
    </Collapse>,
  );
  await rerender(
    <Collapse open={false} keepMounted>
      <Text>After</Text>
    </Collapse>,
  );

  expect(screen.getByText('After', hidden)).toBeOnTheScreen();
});
