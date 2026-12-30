import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { ScrollArea } from './scroll-area';

test('names the region that scrolls and draws its own thumb', async () => {
  await render(
    <ScrollArea testID="area" viewportProps={{ 'aria-label': 'Files', testID: 'view' }}>
      <Text>Row</Text>
    </ScrollArea>,
  );
  const view = screen.getByTestId('view');
  expect(view.props['aria-label']).toBe('Files');
  expect(view.props.showsVerticalScrollIndicator).toBe(false);
  expect(screen.getByText('Row')).toBeOnTheScreen();
  expect(screen.getByTestId('scroll-thumb-vertical', { includeHiddenElements: true })).toBeTruthy();
});

test('scrolls both ways with a thumb for each', async () => {
  const onLayout = jest.fn();
  await render(
    <ScrollArea orientation="both" viewportProps={{ testID: 'view', onLayout }}>
      <Text>Cell</Text>
    </ScrollArea>,
  );
  await fireEvent(screen.getByTestId('view'), 'layout', {
    nativeEvent: { layout: { width: 200, height: 100 } },
  });
  expect(onLayout).toHaveBeenCalled();
  expect(
    screen.getByTestId('scroll-thumb-horizontal', { includeHiddenElements: true }),
  ).toBeTruthy();
});
