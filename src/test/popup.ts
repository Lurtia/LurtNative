// The test renderer lays nothing out, so a popover is told where it opens from.
import { act, fireEvent, screen } from '@testing-library/react-native';
import { View } from 'react-native';

const hidden = { includeHiddenElements: true };

/** Lays out an open popover, so that its rows are drawn. */
export async function placePopup(listHeight = 200) {
  const measureInWindow = (View.prototype as unknown as { measureInWindow: jest.Mock })
    .measureInWindow;
  measureInWindow.mockImplementation(function (this: { props: { testID?: string } }, done) {
    if (this.props.testID === 'popup-screen') done(0, 0, 390, 844);
    else done(16, 100, 358, 44);
  });
  const layout = (width: number, height: number) => ({
    nativeEvent: { layout: { width, height } },
  });
  await fireEvent(screen.getByTestId('popup-screen', hidden), 'layout', layout(390, 844));
  await fireEvent(screen.getByTestId('popup', hidden), 'layout', layout(358, listHeight));
  await act(() => new Promise((shown) => requestAnimationFrame(shown)));
}
