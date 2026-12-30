import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Dimensions, StyleSheet, Text, View } from 'react-native';

import { SheetOnPhonesProvider } from '../../overlays/sheet/sheet-on-phones';
import { Select } from './select';

const colors = [
  { value: 'red', label: 'Red' },
  { value: 'green', label: 'Green' },
  { label: 'More', options: [{ value: 'blue', label: 'Blue', disabled: true }] },
];

// Behind the open sheet, which is modal, so out of a screen reader's reach.
const hidden = { includeHiddenElements: true };
const field = () => screen.getByRole('combobox', { name: 'Colour', ...hidden });

// The test renderer lays nothing out, so a popover is told where its field is.
let fieldTop = 100;
const measureInWindow = (View.prototype as unknown as { measureInWindow: jest.Mock })
  .measureInWindow;
beforeEach(() => {
  fieldTop = 100;
  measureInWindow.mockImplementation(function (this: { props: { testID?: string } }, done) {
    if (this.props.testID === 'popup-screen') done(0, 0, 390, 844);
    else done(16, fieldTop, 358, 44);
  });
});

async function place(listHeight = 200) {
  const layout = (width: number, height: number) => ({
    nativeEvent: { layout: { width, height } },
  });
  await fireEvent(screen.getByTestId('popup-screen', hidden), 'layout', layout(390, 844));
  await fireEvent(screen.getByTestId('popup', hidden), 'layout', layout(358, listHeight));
  // It is shown a frame after it has found its place.
  await act(() => new Promise((shown) => requestAnimationFrame(shown)));
}

const popup = () => StyleSheet.flatten(screen.getByTestId('popup', hidden).props.style);

test('shows the placeholder, then the picked option, and closes', async () => {
  const onValueChange = jest.fn();
  await render(<Select label="Colour" options={colors} onValueChange={onValueChange} />);
  expect(screen.getByText('Choose an option')).toBeOnTheScreen();
  expect(field()).not.toBeExpanded();

  await fireEvent.press(field());
  await place();
  expect(field()).toBeExpanded();
  expect(screen.getByRole('header', { name: 'More' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('radio', { name: 'Green' }));

  expect(onValueChange).toHaveBeenCalledWith('green');
  expect(field()).not.toBeExpanded();
  expect(field()).toHaveAccessibilityValue({ text: 'Green' });
  // The list leaves before it is taken away.
  await waitFor(() => expect(screen.queryByRole('radio')).not.toBeOnTheScreen());
});

test('marks the picked option', async () => {
  await render(<Select label="Colour" options={colors} defaultValue="red" defaultOpen />);
  await place();

  expect(screen.getByRole('radio', { name: 'Red' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Green' })).not.toBeChecked();
});

test('picks several and stays open', async () => {
  const onValueChange = jest.fn();
  await render(
    <Select label="Colour" options={colors} multiple defaultOpen onValueChange={onValueChange} />,
  );
  await place();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Red' }));
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Green' }));

  expect(onValueChange).toHaveBeenLastCalledWith(['red', 'green']);
  expect(screen.getByText('Red, Green', hidden)).toBeOnTheScreen();
  expect(field()).toBeExpanded();

  await fireEvent.press(screen.getByRole('checkbox', { name: 'Red' }));
  expect(onValueChange).toHaveBeenLastCalledWith(['green']);
});

test('does not pick a disabled option', async () => {
  const onValueChange = jest.fn();
  await render(
    <Select label="Colour" options={colors} defaultOpen onValueChange={onValueChange} />,
  );
  await place();

  const blue = screen.getByRole('radio', { name: 'Blue' });
  await fireEvent.press(blue);

  expect(blue).toBeDisabled();
  expect(onValueChange).not.toHaveBeenCalled();
});

test('filters what it shows and tells a screen reader how many are left', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await render(<Select label="Colour" options={colors} searchable defaultOpen />);
  await place();
  const search = screen.getByLabelText('Search…');

  await fireEvent.changeText(search, 'gre');

  expect(screen.getByRole('radio', { name: 'Green' })).toBeOnTheScreen();
  expect(screen.queryByRole('radio', { name: 'Red' })).not.toBeOnTheScreen();
  expect(screen.queryByRole('header', { name: 'More' })).not.toBeOnTheScreen();
  expect(announce).toHaveBeenCalledWith('1 result');

  await fireEvent.changeText(search, 'zzz');
  expect(screen.getByText('No results')).toBeOnTheScreen();
});

test('does not open while disabled', async () => {
  await render(<Select label="Colour" options={colors} disabled defaultOpen />);

  await fireEvent.press(field());

  expect(field()).toBeDisabled();
  expect(screen.queryByRole('radio')).not.toBeOnTheScreen();
});

test('shows its error and takes its name from aria-label', async () => {
  await render(<Select aria-label="Colour" options={colors} error="Pick one" />);

  expect(screen.getByRole('alert', { name: 'Pick one' })).toBeOnTheScreen();
  expect(field().props.accessibilityHint).toBe('Pick one');
});

test('opens under its field, as wide as it', async () => {
  await render(<Select label="Colour" options={colors} defaultOpen />);
  await place();

  expect(popup()).toMatchObject({ top: 152, left: 16, width: 358, opacity: 1 });
});

test('opens above its field when there is no room below', async () => {
  fieldTop = 740;
  await render(<Select label="Colour" options={colors} defaultOpen />);
  await place();

  expect(popup()).toMatchObject({ bottom: 112, maxHeight: 400 });
});

test('closes from a press outside', async () => {
  const onOpenChange = jest.fn();
  await render(<Select label="Colour" options={colors} defaultOpen onOpenChange={onOpenChange} />);
  await place();

  await fireEvent.press(screen.getByRole('button', { name: 'Close' }));

  expect(onOpenChange).toHaveBeenCalledWith(false);
  expect(field()).not.toBeExpanded();
});

test('comes up as a sheet on a phone when asked to', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
  await render(<Select label="Colour" options={colors} sheetOnPhones defaultOpen />);

  expect(screen.getByTestId('sheet-swipe-away', hidden)).toBeTruthy();
  expect(screen.queryByTestId('popup-screen', hidden)).not.toBeOnTheScreen();
  jest.restoreAllMocks();
});

test('takes the setting of a provider, which its own prop overrides', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
  const view = await render(
    <SheetOnPhonesProvider>
      <Select label="Colour" options={colors} defaultOpen />
    </SheetOnPhonesProvider>,
  );
  expect(screen.getByTestId('sheet-swipe-away', hidden)).toBeTruthy();

  await view.rerender(
    <SheetOnPhonesProvider>
      <Select label="Colour" options={colors} sheetOnPhones={false} defaultOpen />
    </SheetOnPhonesProvider>,
  );
  expect(screen.queryByTestId('sheet-swipe-away', hidden)).not.toBeOnTheScreen();
  jest.restoreAllMocks();
});

test('stays a popover on a wide screen', async () => {
  jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  await render(<Select label="Colour" options={colors} sheetOnPhones defaultOpen />);

  expect(screen.getByTestId('popup-screen', hidden)).toBeTruthy();
  jest.restoreAllMocks();
});

test('takes its name from the text in a label that is not plain text', async () => {
  await render(
    <Select
      label={
        <>
          Colour <Text>(optional)</Text>
        </>
      }
      options={colors}
    />,
  );
  expect(screen.getByRole('combobox', { name: 'Colour (optional)' })).toBeOnTheScreen();
});
