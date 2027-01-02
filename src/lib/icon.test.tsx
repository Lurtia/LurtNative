import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Avatar, type AvatarProps } from '../components/data/avatar';
import { ListItem, ListSection } from '../components/data/list';
import { Button } from '../components/forms/button';

/** An avatar of the app's own, which passes on what its place hands it. */
const Member = (props: Partial<AvatarProps>) => <Avatar initials="AB" {...props} />;

test('draws an avatar in a place for an icon, wrapped or not', async () => {
  await render(
    <>
      <ListSection>
        <ListItem title="Ada" leading={<Member />} />
      </ListSection>
      <Button leadingIcon={<Avatar initials="CD" />}>Assign</Button>
      <Avatar testID="odd" initials="EF" {...({ size: 16, color: '#ff0000' } as object)} />
      <Avatar testID="plain" initials="GH" />
    </>,
  );

  expect(screen.getByText('AB', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByText('CD', { includeHiddenElements: true })).toBeOnTheScreen();
  expect(screen.getByTestId('odd').props.className).toBe(
    screen.getByTestId('plain').props.className,
  );
  const ink = (text: string) =>
    StyleSheet.flatten(screen.getByText(text, { includeHiddenElements: true }).props.style);
  expect(ink('EF')).toEqual(ink('GH'));
});
