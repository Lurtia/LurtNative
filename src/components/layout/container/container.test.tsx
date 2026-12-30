import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Container } from './container';

test('keeps its content to the width of its size', async () => {
  await render(
    <Container testID="page" size="md">
      <Text>Words</Text>
    </Container>,
  );
  const style = Object.assign({}, ...[screen.getByTestId('page').props.style].flat(Infinity));
  expect(style).toMatchObject({ maxWidth: 768, paddingHorizontal: 24 });
  expect(screen.getByText('Words')).toBeOnTheScreen();
});
