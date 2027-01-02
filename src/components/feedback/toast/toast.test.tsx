import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Button } from '../../forms/button/button';
import { Modal, ModalContent } from '../../overlays/modal';
import { ToastProvider, useToastManager } from './toast';
import { createToastManager } from './toast-manager';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const wait = (milliseconds: number) => act(() => jest.advanceTimersByTime(milliseconds));

async function setUp(props: Partial<React.ComponentProps<typeof ToastProvider>> = {}) {
  const manager = createToastManager();
  await render(<ToastProvider toastManager={manager} {...props} />, {
    wrapper: GestureHandlerRootView,
  });
  const add = (options: Parameters<typeof manager.add>[0]) => act(() => void manager.add(options));
  return { manager, add };
}

test('adds a toast from inside the app', async () => {
  function Save() {
    const toasts = useToastManager();
    return <Button onPress={() => toasts.add({ title: 'Saved' })}>Save</Button>;
  }
  await render(
    <ToastProvider>
      <Save />
    </ToastProvider>,
    { wrapper: GestureHandlerRootView },
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(screen.getByText('Saved')).toBeOnTheScreen();
});

test('announces a toast and leaves after its timeout', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  const { add } = await setUp({ timeout: 3000 });
  await add({ title: 'Saved', description: 'All good', type: 'success' });

  expect(announce).toHaveBeenCalledWith('Saved. All good', { queue: true });
  expect(screen.getByTestId('toast-icon-success', { includeHiddenElements: true })).toBeTruthy();
  await wait(2999);
  expect(screen.getByText('Saved')).toBeOnTheScreen();
  await wait(1);
  expect(screen.queryByText('Saved')).not.toBeOnTheScreen();
});

test('stops the clock while it is touched', async () => {
  const { add } = await setUp({ timeout: 3000 });
  await add({ title: 'Saved' });

  await wait(2000);
  await fireEvent(screen.getByText('Saved'), 'touchStart');
  await wait(5000);
  expect(screen.getByText('Saved')).toBeOnTheScreen();

  await fireEvent(screen.getByText('Saved'), 'touchEnd');
  await wait(999);
  expect(screen.getByText('Saved')).toBeOnTheScreen();
  await wait(1);
  expect(screen.queryByText('Saved')).not.toBeOnTheScreen();
});

test('keeps a loading toast and one with no timeout', async () => {
  const { add } = await setUp();
  await add({ title: 'Uploading', type: 'loading' });
  await add({ title: 'Read this', timeout: 0 });

  await wait(60_000);

  expect(screen.getByText('Uploading')).toBeOnTheScreen();
  expect(screen.getByText('Read this')).toBeOnTheScreen();
});

test('closes from the X, unless it has none', async () => {
  const { add } = await setUp({ closeLabel: 'Dismiss' });
  await add({ title: 'Saved' });
  await add({ title: 'Stays', data: { closeButton: false } });
  expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1);

  await fireEvent.press(screen.getByRole('button', { name: 'Dismiss' }));

  expect(screen.queryByText('Saved')).not.toBeOnTheScreen();
});

// What a press hands over; the test renderer has no event of its own.
const pressEvent = () => ({
  defaultPrevented: false,
  preventDefault() {
    this.defaultPrevented = true;
  },
});

test('runs its action and closes', async () => {
  const onClick = jest.fn();
  const { add } = await setUp();
  await add({ title: 'Deleted', actionProps: { children: 'Undo', onClick } });

  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }), pressEvent());

  expect(onClick).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Deleted')).not.toBeOnTheScreen();
});

test('stays when its action says so', async () => {
  const { add } = await setUp();
  await add({
    title: 'Deleted',
    actionProps: { children: 'Undo', onPress: (event) => event.preventDefault() },
  });

  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }), pressEvent());

  expect(screen.getByText('Deleted')).toBeOnTheScreen();
});

test('shows as many as its limit, the others after them', async () => {
  const { manager, add } = await setUp({ limit: 2 });
  await add({ id: '1', title: 'One' });
  await add({ id: '2', title: 'Two' });
  await add({ id: '3', title: 'Three' });
  expect(screen.queryByText('One')).not.toBeOnTheScreen();

  await act(() => manager.close('3'));

  expect(screen.getByText('One')).toBeOnTheScreen();
});

test('shows over an open dialog, with one clock and said once', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  announce.mockClear();
  const manager = createToastManager();
  const app = (open: boolean) => (
    <ToastProvider toastManager={manager} timeout={3000}>
      <Modal open={open}>
        <ModalContent title="Dialog" />
      </Modal>
    </ToastProvider>
  );
  const view = await render(app(false), { wrapper: GestureHandlerRootView });
  await act(() => void manager.add({ title: 'Saved' }));
  await wait(1000);

  await view.rerender(app(true));
  const native = view.root!.queryAll((node) => node.type === 'Modal')[0];
  await fireEvent(native ?? screen.getByTestId('overlay'), 'show');

  // The one in the dialog; that of the app is under it, out of reach.
  expect(screen.getAllByText('Saved')).toHaveLength(1);
  await wait(1000);
  await view.rerender(app(false));
  await wait(999);
  expect(screen.getByText('Saved')).toBeOnTheScreen();
  await wait(1);
  expect(screen.queryByText('Saved')).not.toBeOnTheScreen();
  expect(announce).toHaveBeenCalledTimes(1);
});

test('has to be inside a provider', async () => {
  function Orphan() {
    useToastManager();
    return null;
  }
  jest.spyOn(console, 'error').mockImplementation(() => {});

  await expect(render(<Orphan />)).rejects.toThrow('ToastProvider');
  jest.restoreAllMocks();
});

test('waits for a screen reader when there is something to act on, and names it', async () => {
  const reader = jest.spyOn(AccessibilityInfo, 'isScreenReaderEnabled').mockResolvedValue(true);
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions');
  const { add } = await setUp({ timeout: 3000 });
  await add({ title: 'Deleted', actionProps: { children: 'Undo' } });
  await wait(10000);

  expect(screen.getByText('Deleted')).toBeOnTheScreen();
  expect(announce).toHaveBeenLastCalledWith('Deleted. Undo', { queue: true });
  reader.mockRestore();
});
