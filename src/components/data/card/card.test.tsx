import { fireEvent, render, screen } from '@testing-library/react-native';

import { Card, CardDescription, CardTitle } from './card';

test('is a plain surface with a heading', async () => {
  await render(
    <Card>
      <CardTitle>Plan</CardTitle>
      <CardDescription>Free</CardDescription>
    </Card>,
  );

  expect(screen.getByRole('header', { name: 'Plan' })).toBeOnTheScreen();
  expect(screen.queryByRole('button')).not.toBeOnTheScreen();
});

test('is one button when interactive', async () => {
  const onPress = jest.fn();
  await render(
    <Card interactive onPress={onPress}>
      <CardTitle>Plan</CardTitle>
    </Card>,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Plan' }));

  expect(onPress).toHaveBeenCalled();
  expect(screen.queryByRole('header')).not.toBeOnTheScreen();
});

test('does not press while disabled', async () => {
  const onPress = jest.fn();
  await render(
    <Card interactive disabled onPress={onPress} aria-label="Plan">
      <CardTitle>Plan</CardTitle>
    </Card>,
  );

  const card = screen.getByRole('button', { name: 'Plan' });
  await fireEvent.press(card);

  expect(card).toBeDisabled();
  expect(onPress).not.toHaveBeenCalled();
});

test('dims only a card that can be pressed', async () => {
  await render(
    <>
      <Card testID="plain" disabled>
        <CardTitle>Plan</CardTitle>
      </Card>
      <Card testID="button" interactive disabled aria-label="Team">
        <CardTitle>Team</CardTitle>
      </Card>
    </>,
  );

  expect(screen.getByTestId('plain').props.className).not.toContain('opacity-45');
  expect(screen.getByTestId('button').props.className).toContain('opacity-45');
});

test('takes a smaller corner inside another card', async () => {
  await render(
    <Card testID="outer">
      <Card testID="inner">
        <CardTitle>Nested</CardTitle>
      </Card>
    </Card>,
  );

  expect(screen.getByTestId('inner').props.className).toContain('rounded-lg');
  expect(screen.getByTestId('outer').props.className).not.toContain('rounded-lg');
});
