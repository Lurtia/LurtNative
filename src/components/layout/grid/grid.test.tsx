import { render, screen } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { columnsAt, Grid } from './grid';

test('takes the columns of the widest breakpoint that fits', () => {
  const columns = { base: 1, sm: 2, lg: 4 } as const;
  expect(columnsAt(columns, 390)).toBe(1);
  expect(columnsAt(columns, 834)).toBe(2);
  expect(columnsAt(columns, 1366)).toBe(4);
  expect(columnsAt(3, 390)).toBe(3);
  expect(columnsAt({ md: 2 }, 390)).toBe(1);
});

test('shows its items', async () => {
  await render(
    <Grid columns={2} gap={16}>
      <Text key="a">One</Text>
      <Text key="b">Two</Text>
    </Grid>,
  );
  expect(screen.getByText('One')).toBeOnTheScreen();
  expect(screen.getByText('Two')).toBeOnTheScreen();
});

test('keeps the style a Pressable takes as a function', async () => {
  await render(
    <Grid>
      <Pressable key="a" testID="cell" style={() => ({ opacity: 0.5 })} />
    </Grid>,
  );

  expect(screen.getByTestId('cell')).toHaveStyle({ opacity: 0.5, flexGrow: 1 });
});
