// The test renderer lays nothing out, so a popover is told where it opens from.
import { act, fireEvent, screen } from '@testing-library/react-native';
import { View } from 'react-native';

const hidden = { includeHiddenElements: true };
const frame = () => act(() => new Promise((shown) => requestAnimationFrame(shown)));

/** Lays out an open popover, so that its rows are drawn. */
export async function placePopup(listHeight = 200) {
  const measureInWindow = (View.prototype as unknown as { measureInWindow: jest.Mock })
    .measureInWindow;
  measureInWindow.mockImplementation(function (this: { props: { testID?: string } }, done) {
    if (this.props.testID === 'popup-screen') done(0, 0, 390, 844);
    else done(16, 100, 358, 44);
  });
  // A popup that follows its field measures it on the next frame.
  await frame();
  const layout = (width: number, height: number) => ({
    nativeEvent: { layout: { width, height } },
  });
  const around = screen.getByTestId('popup-screen', hidden);
  if (around.props.onLayout) {
    await fireEvent(around, 'layout', layout(390, 844));
    await fireEvent(screen.getByTestId('popup', hidden), 'layout', layout(358, listHeight));
  }
  await frame();
}
