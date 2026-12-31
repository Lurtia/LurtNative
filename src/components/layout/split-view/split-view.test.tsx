import { render, screen } from '@testing-library/react-native';
import { useWindowDimensions } from 'react-native';

import { Text } from '../../typography/text';
import { SplitView, SplitViewDetail, SplitViewPrimary } from './split-view';

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: unknown }) => children,
  // Every setting of a gesture hands the gesture back.
  Gesture: {
    Pan: () => {
      const gesture: object = new Proxy({}, { get: () => () => gesture });
      return gesture;
    },
  },
}));

const wide = (width: number) =>
  jest.mocked(useWindowDimensions).mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });

const split = (open: boolean, detail: string) => (
  <SplitView open={open}>
    <SplitViewPrimary>
      <Text>List</Text>
    </SplitViewPrimary>
    <SplitViewDetail contentKey={detail}>
      <Text>{detail}</Text>
    </SplitViewDetail>
  </SplitView>
);

test('shows both panes on a tablet', async () => {
  wide(1024);
  await render(split(false, 'Pick a message'));
  expect(screen.getByText('List')).toBeOnTheScreen();
  expect(screen.getByText('Pick a message')).toBeOnTheScreen();
});

test('takes turns on a phone, keeping what it showed while it leaves', async () => {
  wide(390);
  const view = await render(split(false, 'Nothing'));
  expect(screen.queryByText('Nothing')).not.toBeOnTheScreen();

  await view.rerender(split(true, 'Message 1'));
  expect(screen.getByText('Message 1')).toBeOnTheScreen();
  expect(screen.queryByText('List')).not.toBeOnTheScreen();

  await view.rerender(split(false, 'Nothing'));
  expect(screen.getByText('List')).toBeOnTheScreen();
  expect(screen.getByText('Message 1', { includeHiddenElements: true })).toBeTruthy();
});
