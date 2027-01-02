import { render, screen } from '@testing-library/react-native';

import { Divider } from './divider';

test('is a separator', async () => {
  await render(<Divider testID="line" />);

  expect(screen.getByTestId('line').props.role).toBe('separator');
});

test('shows its label as plain text', async () => {
  await render(<Divider testID="line">or</Divider>);

  expect(screen.getByText('or')).toBeOnTheScreen();
  expect(screen.getByTestId('line').props.role).toBeUndefined();
});

test('draws a full line for a label variant without a label', async () => {
  await render(<Divider testID="line" variant="label" />);

  expect(screen.getByTestId('line').props.role).toBe('separator');
});

test('draws a vertical line without words', async () => {
  await render(
    <Divider testID="line" orientation="vertical">
      or
    </Divider>,
  );

  expect(screen.getByTestId('line').props.role).toBe('separator');
  expect(screen.queryByText('or')).toBeNull();
});
