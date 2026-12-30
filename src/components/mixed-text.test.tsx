// Text beside an element, such as `Inbox <Text>3</Text>`, needs a Text of its own.
import { render, screen } from '@testing-library/react-native';

import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Toggle,
  Tag,
  InputAddon,
  Divider,
  Text,
} from '..';

const cases: [string, React.ReactElement][] = [
  [
    'Button',
    <Button key="a">
      Inbox <Text>3</Text>
    </Button>,
  ],
  [
    'Badge',
    <Badge key="b">
      Inbox <Text>3</Text>
    </Badge>,
  ],
  [
    'Toggle',
    <Toggle key="c">
      Inbox <Text>3</Text>
    </Toggle>,
  ],
  [
    'Tag',
    <Tag key="d">
      Inbox <Text>3</Text>
    </Tag>,
  ],
  [
    'InputAddon',
    <InputAddon key="h">
      Inbox <Text>3</Text>
    </InputAddon>,
  ],
  [
    'Divider',
    <Divider key="i">
      Inbox <Text>3</Text>
    </Divider>,
  ],
  [
    'TableCell',
    <Table key="t" aria-label="t" layout="table">
      <TableBody>
        <TableRow>
          <TableCell>
            Total <Text>3</Text>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  ],
];
test.each(cases)('%s draws text beside an element', async (_name, element) => {
  await render(element);
  expect(screen.getByText('3', { includeHiddenElements: true })).toBeOnTheScreen();
});
