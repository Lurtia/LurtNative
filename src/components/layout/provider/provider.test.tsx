import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../../forms/button/button';
import { useToastManager } from '../../feedback/toast';
import { Sheet, SheetContent, SheetTrigger } from '../../overlays/sheet';
import { LurtProvider } from './provider';

function Screen() {
  const toasts = useToastManager();
  return (
    <Sheet>
      <SheetTrigger render={<Button />}>Open</SheetTrigger>
      <SheetContent title="Menu">
        <Button onPress={() => toasts.add({ title: 'From the sheet' })}>Notify</Button>
      </SheetContent>
    </Sheet>
  );
}

test('gives its children toasts and sheets', async () => {
  await render(
    <LurtProvider toast={{ position: 'top-center' }}>
      <Screen />
    </LurtProvider>,
  );

  await fireEvent.press(screen.getByRole('button', { name: 'Open' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Notify' }));

  expect(screen.getByText('From the sheet', { includeHiddenElements: true })).toBeOnTheScreen();
});
