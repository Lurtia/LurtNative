import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Stack, StackItem } from './stack';

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

test('spaces its items by the gap', async () => {
  await render(
    <Stack testID="stack" gap={16} orientation="horizontal">
      <StackItem key="a">
        <Text>One</Text>
      </StackItem>
    </Stack>,
  );
  expect(flat(screen.getByTestId('stack').props.style)).toMatchObject({ gap: 16 });
  expect(screen.getByText('One')).toBeOnTheScreen();
});

test('can be drawn as another element', async () => {
  await render(
    <Stack render={<Text testID="as" />} gap={8}>
      text
    </Stack>,
  );
  expect(screen.getByTestId('as')).toHaveTextContent('text');
});
