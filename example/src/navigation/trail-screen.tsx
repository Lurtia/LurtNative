import { Breadcrumb, Breadcrumbs, Button, Pagination, Text } from '@lurtia/lurt-native';
import { House } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Demo, Screen } from './screen';

const path = ['Home', 'Projects', 'Website redesign', 'Design', 'Logo'];

export function TrailScreen({ onBack }: { onBack: () => void }) {
  const [depth, setDepth] = useState(3);
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(20);

  return (
    <Screen title="Breadcrumbs and Pagination" onBack={onBack}>
      <Demo title="Breadcrumbs">
        <Breadcrumbs>
          {path.slice(0, depth).map((name, index) => (
            <Breadcrumb
              key={name}
              icon={index === 0 ? <House /> : undefined}
              current={index === depth - 1}
              onPress={() => setDepth(index + 1)}
            >
              {name}
            </Breadcrumb>
          ))}
        </Breadcrumbs>
        <View className="flex-row">
          <Button
            variant="secondary"
            disabled={depth === path.length}
            onPress={() => setDepth(depth + 1)}
          >
            Go deeper
          </Button>
        </View>
      </Demo>
      <Demo title="Pagination">
        <Pagination count={count} page={page} onPageChange={setPage} />
        <Text size="md" tone="muted">{`Page ${Math.min(page, count)} of ${count}`}</Text>
        <Pagination count={1200} defaultPage={600} />
        <Pagination count={3} />
        <View className="flex-row gap-2">
          <Button variant="secondary" onPress={() => setCount(count === 20 ? 4 : 20)}>
            {count === 20 ? 'Fewer pages' : 'More pages'}
          </Button>
        </View>
      </Demo>
    </Screen>
  );
}
