import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type * as React from 'react';
import type * as ReactNative from 'react-native';
import { useContext, useEffect } from 'react';
import { Dimensions, Keyboard, Platform, Pressable, StyleSheet, Text } from 'react-native';

import { FilePickerContext } from '../components/forms/file-upload/picker';
import { BottomPanel, type BottomPanelProps } from './bottom-panel';
import { ClipboardProvider, useWriteText } from './clipboard';
import { PanelHost } from './panel-stack';

type Gestures = () => { handleOnEnd: (source: number, event: { velocityY: number }) => void };
type Backdrop = React.ComponentType<object>;

interface SheetProps {
  ref: React.Ref<unknown>;
  children: React.ReactNode;
  containerComponent: React.ComponentType<{ children: React.ReactNode }>;
  backdropComponent: Backdrop;
  gestureEventsHandlersHook: Gestures;
  animationConfigs: object;
  accessibilityRole?: string | null;
  accessibilityLabel?: string | null;
}

// A sheet that draws its parts and does nothing by itself.
const mockSheet = {
  props: [] as SheetProps[],
  backdrop: {} as { pressBehavior?: unknown; onPress?: () => void },
  end: jest.fn(),
  dismiss: jest.fn(),
  snapToIndex: jest.fn(),
  position: 0,
  move: jest.fn(),
  keyboard: {
    get: () => ({ status: 1, height: 696, heightWithinContainer: 224 }),
    set: jest.fn<void, [{ height: number }]>(),
  },
  layout: {
    state: { containerHeight: 812 },
    modify: (change: (state: { containerHeight: number }) => unknown) => {
      change(mockSheet.layout.state);
    },
  },
};
jest.mock('@gorhom/bottom-sheet', () => {
  const { useImperativeHandle } = jest.requireActual<typeof React>('react');
  const { Pressable: Grip, ScrollView } = jest.requireActual<typeof ReactNative>('react-native');
  function Drag({ use }: { use: Gestures }) {
    const { handleOnEnd } = use();
    return <Grip testID="let-go" onPress={() => handleOnEnd(1, { velocityY: 0 })} />;
  }
  return {
    BottomSheetModalProvider: ({ children }: { children: React.ReactNode }) => children,
    BottomSheetModal: (props: SheetProps) => {
      mockSheet.props.push(props);
      useImperativeHandle(props.ref, () => ({
        present: () => {},
        dismiss: mockSheet.dismiss,
        snapToIndex: mockSheet.snapToIndex,
      }));
      const Container = props.containerComponent;
      const Dimmed = props.backdropComponent;
      return (
        <Container>
          <Dimmed />
          <Drag use={props.gestureEventsHandlersHook} />
          {props.children}
        </Container>
      );
    },
    BottomSheetBackdrop: (props: typeof mockSheet.backdrop) => {
      mockSheet.backdrop = props;
      return null;
    },
    BottomSheetScrollView: ScrollView,
    useGestureEventsHandlersDefault: () => ({ handleOnEnd: mockSheet.end }),
    KEYBOARD_STATUS: { SHOWN: 1 },
    ANIMATION_SOURCE: { SNAP_POINT_CHANGE: 2 },
    useBottomSheetInternal: () => ({
      enablePanDownToClose: true,
      animatedPosition: { get: () => mockSheet.position },
      animatedDetentsState: {
        get: () => ({ highestDetentPosition: 400, closedDetentPosition: 800 }),
      },
      animatedKeyboardState: mockSheet.keyboard,
      animatedLayoutState: mockSheet.layout,
      animateToPosition: mockSheet.move,
    }),
  };
});

const reducedMotion = () =>
  jest.spyOn(require('react-native-reanimated'), 'useReducedMotion').mockReturnValue(true);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockSheet.props = [];
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const last = () => mockSheet.props.at(-1)!;
const wait = (ms = 50) => act(async () => jest.advanceTimersByTime(ms));
/** The sheet says that it is up. */
const comesUp = () =>
  act(async () => {
    (last() as unknown as { onChange: (index: number) => void }).onChange(0);
    jest.advanceTimersByTime(50);
  });

const panel = (open: boolean, props: Partial<BottomPanelProps> = {}) => (
  <BottomPanel open={open} onOpenChange={() => {}} {...props}>
    <Text>Body</Text>
  </BottomPanel>
);

const opacity = (testID = 'panel-frame') =>
  StyleSheet.flatten(screen.getByTestId(testID, { includeHiddenElements: true }).props.style)
    .opacity;

test('under reduced motion, fades all of itself out before it goes', async () => {
  reducedMotion();
  const view = await render(panel(true));
  await comesUp();
  expect(opacity()).toBe(1);

  await view.rerender(panel(false));
  await view.rerender(panel(false));

  expect(opacity()).toBe(0);
  expect(mockSheet.dismiss).not.toHaveBeenCalled();
  await wait(500);
  expect(mockSheet.dismiss).toHaveBeenCalledTimes(1);
});

test('under reduced motion, begins to fade in only once it is up', async () => {
  reducedMotion();
  const view = await render(panel(true));
  await view.rerender(panel(true));

  // Still being put on the screen.
  expect(opacity()).toBe(0);
  await comesUp();
  await view.rerender(panel(true));
  expect(opacity()).toBe(1);
});

test('under reduced motion, a press on the backdrop asks, so that it can fade', async () => {
  reducedMotion();
  const onOpenChange = jest.fn();
  await render(panel(true, { onOpenChange }));

  // The sheet is not to close itself.
  expect(mockSheet.backdrop.pressBehavior).toBe(0);
  await act(async () => mockSheet.backdrop.onPress?.());

  expect(onOpenChange).toHaveBeenCalledWith(false);
});

test("a press on the backdrop is the sheet's own otherwise", async () => {
  await render(panel(true));

  expect(mockSheet.backdrop.pressBehavior).toBe('close');
  expect(mockSheet.backdrop.onPress).toBeUndefined();
});

test('under reduced motion, one swiped away stays where it was let go, to fade', async () => {
  reducedMotion();
  const onOpenChange = jest.fn();
  await render(panel(true, { onOpenChange }));
  await comesUp();
  mockSheet.position = 700;

  await fireEvent.press(screen.getByTestId('let-go'));
  await wait();

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(mockSheet.end).not.toHaveBeenCalled();
  // This caller kept it open, so it goes back up.
  expect(mockSheet.snapToIndex).toHaveBeenCalledWith(0);
});

test.each([
  ['a short drag under reduced motion', true, 450],
  ['a drag with motion', false, 700],
])('the sheet settles %s itself', async (_name, reduced, position) => {
  if (reduced) reducedMotion();
  await render(panel(true));
  mockSheet.position = position;

  await fireEvent.press(screen.getByTestId('let-go'));

  expect(mockSheet.end).toHaveBeenCalledTimes(1);
});

test('takes no press on its way out, which would act twice', async () => {
  const onPress = jest.fn();
  const view = await render(<Acting open onPress={onPress} />);
  await comesUp();
  await fireEvent.press(screen.getByText('Act'));

  await view.rerender(<Acting open={false} onPress={onPress} />);
  await fireEvent.press(screen.getByText('Act', { includeHiddenElements: true }));

  expect(onPress).toHaveBeenCalledTimes(1);
});

function Acting({ open, onPress }: { open: boolean; onPress: () => void }) {
  return (
    <BottomPanel
      open={open}
      onOpenChange={() => {}}
      header={
        <Pressable onPress={onPress}>
          <Text>Act</Text>
        </Pressable>
      }
    >
      <Text>Body</Text>
    </BottomPanel>
  );
}

test('is not a slider of its own to a screen reader', async () => {
  await render(panel(true));

  expect(last().accessibilityRole).toBeNull();
  expect(last().accessibilityLabel).toBeNull();
});

test('on Android, only the sheet on top is in reach of a screen reader', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const scene = (first: boolean, second: boolean) => (
    <PanelHost>
      <Text>Page</Text>
      {panel(first)}
      {panel(second)}
    </PanelHost>
  );
  const reach = () =>
    screen
      .getAllByTestId('panel-frame', { includeHiddenElements: true })
      .map((frame) => frame.props.importantForAccessibility);
  const page = () =>
    screen.getByTestId('behind-panels', { includeHiddenElements: true }).props
      .importantForAccessibility;

  const view = await render(scene(false, false));
  expect(page()).toBe('auto');

  await view.rerender(scene(true, false));
  expect(page()).toBe('no-hide-descendants');
  expect(reach()[0]).toBe('auto');

  await view.rerender(scene(true, true));
  expect(reach()).toEqual(['no-hide-descendants', 'auto']);

  await view.rerender(scene(false, false));
  expect(page()).toBe('auto');
});

test('on Android, heeds a keyboard a rotation left up with no field focused', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const listen = jest.spyOn(Keyboard, 'addListener');
  const turns = jest.spyOn(Dimensions, 'addEventListener');
  await render(panel(true));
  const [, shown] = listen.mock.calls.find(([name]) => name === 'keyboardDidShow')!;
  const show = () => act(async () => shown({ endCoordinates: { screenY: 578 } } as never));
  const set = mockSheet.keyboard.set as unknown as jest.Mock<object, [(state: object) => object]>;

  await show();
  expect(set).not.toHaveBeenCalled();

  const size = { window: Dimensions.get('window'), screen: Dimensions.get('screen') };
  await act(async () => turns.mock.calls.forEach(([, turned]) => turned(size)));
  await show();

  // The sheet heeds it once some field is taken to be focused, and no other one is.
  const update = set.mock.lastCall![0];
  expect(update({ status: 2 })).toEqual({ status: 2, target: -1 });
  expect(update({ target: 7 })).toEqual({ target: 7 });
});

test('carries the providers of the library into the sheet, which is drawn elsewhere', async () => {
  function Reader() {
    const write = useWriteText();
    const picker = useContext(FilePickerContext);
    return (
      <Text>
        {write ? 'can copy' : 'cannot copy'}, {picker ? 'can pick' : 'cannot pick'}
      </Text>
    );
  }
  await render(
    <ClipboardProvider writeText={() => {}}>
      <FilePickerContext value={{}}>
        <BottomPanel open onOpenChange={() => {}}>
          <Reader />
        </BottomPanel>
      </FilePickerContext>
    </ClipboardProvider>,
  );

  // Where the sheet draws it, away from both providers.
  await render(<>{last().children}</>);

  expect(screen.getByText('can copy, can pick')).toBeOnTheScreen();
});

test('follows content that changes its height while it is up', async () => {
  await render(panel(true));
  await comesUp();
  const grow = (height: number) =>
    fireEvent(screen.getByTestId('panel-content'), 'layout', {
      nativeEvent: { layout: { height } },
    });
  const spring = last().animationConfigs;

  await grow(200);
  expect(last().animationConfigs).toBe(spring);

  // One change on its own is the spring's to animate.
  await grow(240);
  expect(last().animationConfigs).toBe(spring);

  await grow(260);
  expect(last().animationConfigs).toEqual({ duration: 0 });

  await wait(500);
  expect(last().animationConfigs).toBe(spring);
});

// Those below make up for what the sheet itself gets wrong after a rotation.

test('keeps the sheet to the area that is left of its insets as they change', async () => {
  await render(panel(true, { floating: true }));

  await fireEvent(screen.getByTestId('panel-frame'), 'layout', {
    nativeEvent: { layout: { height: 402 } },
  });

  // Less the 12px under a floating one.
  expect(mockSheet.layout.state.containerHeight).toBe(390);
});

test('takes the keyboard for as tall as it is on the screen as it now stands', async () => {
  const listen = jest.spyOn(Keyboard, 'addListener');
  jest
    .spyOn(require('react-native-reanimated'), 'useAnimatedReaction')
    .mockImplementation((...args: unknown[]) => {
      const [prepare, react] = args as [() => unknown, (value: unknown) => void];
      useEffect(() => react(prepare()));
    });
  // In landscape, in a sheet that came up in portrait.
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 874, height: 402, scale: 3, fontScale: 1 });
  await render(panel(true));
  const [, shown] = listen.mock.calls.find(([name]) => name === 'keyboardWillShow')!;

  await act(async () => shown({ endCoordinates: { screenY: 178 } } as never));

  expect(mockSheet.keyboard.set).toHaveBeenLastCalledWith(
    expect.objectContaining({ status: 1, height: 224 }),
  );
});

test('after a rotation, sends the sheet to where it belongs above the keyboard', async () => {
  jest
    .spyOn(require('react-native-reanimated'), 'useAnimatedReaction')
    .mockImplementation((...args: unknown[]) => {
      const [prepare, react] = args as [() => unknown, (now: unknown, before: unknown) => void];
      useEffect(() => react(prepare(), null));
    });
  const listen = jest.spyOn(Dimensions, 'addEventListener');
  await render(panel(true));
  expect(mockSheet.move).not.toHaveBeenCalled();

  await act(async () => {
    listen.mock.calls.forEach(([, turned]) =>
      turned({ window: Dimensions.get('window'), screen: Dimensions.get('screen') }),
    );
  });

  // As high as its new height reaches, less the keyboard.
  expect(mockSheet.move).toHaveBeenLastCalledWith(400 - 224, 2);
});
