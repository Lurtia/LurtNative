import {
  Button,
  Card,
  Container,
  Grid,
  Stack,
  StackItem,
  Text,
  type ContainerSize,
  type GridColumns,
  type StackGap,
} from '@lurtia/lurt-native';
import { useState } from 'react';

import { Demo, Screen } from './screen';

export function LayoutScreen({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState([1, 2, 3]);
  const [next, setNext] = useState(4);
  const [gap, setGap] = useState<StackGap>(8);
  const [columns, setColumns] = useState<GridColumns>(2);
  const [size, setSize] = useState<ContainerSize>('md');

  const add = () => {
    setItems([...items, next]);
    setNext(next + 1);
  };

  return (
    <Screen title="Stack, Grid, Container" onBack={onBack}>
      <Demo title="Stack">
        <Stack orientation="horizontal" gap={8}>
          <Button variant="secondary" onPress={add}>
            Add
          </Button>
          <Button variant="secondary" onPress={() => setItems(items.slice(1))}>
            Remove
          </Button>
          <Button variant="secondary" onPress={() => setGap(gap === 8 ? 24 : 8)}>
            Gap
          </Button>
        </Stack>
        <Stack orientation="horizontal" gap={gap}>
          {items.map((item) => (
            <StackItem key={item}>
              <Card>
                <Text size="md">{`Item ${item}`}</Text>
              </Card>
            </StackItem>
          ))}
        </Stack>
      </Demo>
      <Demo title="Grid">
        <Stack orientation="horizontal" gap={8}>
          <Button variant="secondary" onPress={() => setColumns(columns === 2 ? 3 : 2)}>
            {`${columns} columns`}
          </Button>
        </Stack>
        <Grid columns={columns} gap={8}>
          {items.map((item) => (
            <Card key={item}>
              <Text size="md">{`Cell ${item}`}</Text>
            </Card>
          ))}
        </Grid>
      </Demo>
      <Demo title="Container">
        <Stack orientation="horizontal" gap={8}>
          <Button variant="secondary" onPress={() => setSize(size === 'md' ? 'xs' : 'md')}>
            {`Size ${size}`}
          </Button>
        </Stack>
        <Container size={size} className="bg-surface-inset py-4">
          <Text size="md">A readable column, centred on a wide screen.</Text>
        </Container>
      </Demo>
    </Screen>
  );
}
