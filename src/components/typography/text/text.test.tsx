import { render, screen } from '@testing-library/react-native';

import { Heading } from './heading';
import { Text } from './text';

test('takes the class of its size, weight and tone', async () => {
  await render(
    <Text size="sm" weight="medium" tone="muted">
      Saved
    </Text>,
  );

  const { className } = screen.getByText('Saved').props;
  expect(className).toContain('text-body-sm-medium');
  expect(className).toContain('text-text-muted');
});

test('lets its own class win', async () => {
  await render(<Text className="text-overline-md">New</Text>);

  const { className } = screen.getByText('New').props;
  expect(className).toContain('text-overline-md');
  expect(className).not.toContain('text-body-xl');
});

test('renders another element that keeps its own props', async () => {
  await render(<Text render={<Text testID="own" />}>Hello</Text>);

  expect(screen.getByTestId('own')).toHaveTextContent('Hello');
});

test('a heading is a header in the style of its level', async () => {
  await render(<Heading level="h3">Settings</Heading>);

  const heading = screen.getByRole('header', { name: 'Settings' });
  expect(heading.props.className).toContain('text-heading-h3');
});
