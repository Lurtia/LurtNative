import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { PortalHost } from '../../../lib/portal';
import { placePopup } from '../../../test/popup';
import { Combobox } from '../../forms/combobox';
import { Field } from '../../forms/field/field';
import { TextField } from '../../forms/text-field';
import { WindowHost } from './window-host';

const fruit = [
  { value: 'apple', label: 'Apple' },
  { value: 'pear', label: 'Pear' },
];

test('draws the list of a combobox inside the modal around it', async () => {
  await render(
    <PortalHost>
      <Modal visible testID="window">
        <WindowHost>
          <Combobox aria-label="Fruit" options={fruit} />
        </WindowHost>
      </Modal>
    </PortalHost>,
  );

  await fireEvent(screen.getByLabelText('Fruit'), 'focus');
  await fireEvent.changeText(screen.getByLabelText('Fruit'), 'p');
  await placePopup();

  expect(within(screen.getByTestId('window')).getByText('Pear')).toBeOnTheScreen();
});

test('keeps the field it was opened from away from the fields inside', async () => {
  await render(
    <Field label="Outside" disabled>
      <Modal visible>
        <WindowHost>
          <TextField testID="inside" />
        </WindowHost>
      </Modal>
    </Field>,
  );

  expect(screen.queryByLabelText('Outside')).toBeNull();
  expect(screen.getByTestId('inside').props.editable).toBe(true);
});
