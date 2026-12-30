import { fireEvent, render, screen } from '@testing-library/react-native';
import { ScrollView } from 'react-native';

import { OptionList } from '../components/forms/select/option-list';
import { PickerList } from '../components/overlays/picker/picker-list';
import { useViewport, ViewportContext } from './windowed';

const options = Array.from({ length: 500 }, (_, index) => ({
  value: String(index),
  label: `Row ${index}`,
}));
const sections = [{ label: undefined, options }];

function InView({ children }: { children: React.ReactNode }) {
  const viewport = useViewport();
  return (
    <ScrollView testID="scroll" onScroll={viewport.onScroll} onLayout={viewport.onLayout}>
      <ViewportContext value={viewport}>{children}</ViewportContext>
    </ScrollView>
  );
}

const lists = {
  OptionList: (
    <OptionList
      sections={sections}
      selected={[]}
      multiple={false}
      rich={false}
      emptyMessage=""
      onPick={() => {}}
    />
  ),
  PickerList: (
    <PickerList
      sections={sections}
      selected={[]}
      multiple={false}
      message=""
      messageKey=""
      onPick={() => {}}
      createText={null}
      createUnavailable={undefined}
      onCreate={() => {}}
    />
  ),
};

const scroll = (y: number) =>
  fireEvent.scroll(screen.getByTestId('scroll'), { nativeEvent: { contentOffset: { y } } });

test.each(Object.entries(lists))('%s draws only the rows near what is in view', async (_, list) => {
  await render(<InView>{list}</InView>);
  await fireEvent(screen.getByTestId('scroll'), 'layout', {
    nativeEvent: { layout: { height: 400 } },
  });

  expect(screen.getByRole('radio', { name: 'Row 0' })).toBeOnTheScreen();
  expect(screen.getAllByRole('radio').length).toBeLessThan(80);

  // Row 300, at 48 a row.
  await scroll(14400);

  expect(screen.getByRole('radio', { name: 'Row 300' })).toBeOnTheScreen();
  expect(screen.queryByRole('radio', { name: 'Row 0' })).toBeNull();
  expect(screen.getAllByRole('radio').length).toBeLessThan(80);
});

test('draws every row where nothing says what is in view', async () => {
  await render(lists.OptionList);

  expect(screen.getAllByRole('radio')).toHaveLength(500);
});
