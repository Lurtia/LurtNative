import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Button } from '../button/button';
import { ButtonGroup } from './button-group';

const style = (name: string) =>
  StyleSheet.flatten(screen.getByRole('button', { name }).props.style);

test('rounds its ends and keeps the corners between members small', async () => {
  await render(
    <ButtonGroup>
      <Button>Day</Button>
      <Button>Week</Button>
      <Button>Month</Button>
    </ButtonGroup>,
  );

  expect(style('Day')).toMatchObject({ borderTopLeftRadius: 16, borderTopRightRadius: 6 });
  expect(style('Week')).toMatchObject({ borderTopLeftRadius: 6, borderTopRightRadius: 6 });
  expect(style('Month')).toMatchObject({ borderTopLeftRadius: 6, borderTopRightRadius: 16 });
});

test('turns its corners with a vertical layout', async () => {
  await render(
    <ButtonGroup orientation="vertical" size="lg">
      <Button>Up</Button>
      <Button>Down</Button>
    </ButtonGroup>,
  );

  expect(style('Up')).toMatchObject({ borderTopRightRadius: 24, borderBottomLeftRadius: 6 });
});

test('disables every button inside', async () => {
  await render(
    <ButtonGroup disabled>
      <Button>Day</Button>
    </ButtonGroup>,
  );

  expect(screen.getByRole('button', { name: 'Day' })).toBeDisabled();
});
