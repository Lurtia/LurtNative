import {
  Alert,
  Button,
  Card,
  EmptyState,
  Heading,
  ProgressBar,
  ProgressCircle,
  Skeleton,
  SkeletonContent,
  Spinner,
  Text,
} from '@lurtia/lurt-native';
import { View } from 'react-native';

import { useDemo } from './demo-state';

const Label = ({ children }: { children: string }) => (
  <Text size="sm" tone="muted">
    {children}
  </Text>
);

export function FeedbackShowcase({ open: requested }: { open?: string }) {
  const [changed, setChanged] = useDemo(requested, 'feedback');
  const value = changed ? 85 : 35;

  return (
    <View className="gap-3">
      <Heading level="h5">Feedback</Heading>
      <Card className="gap-4">
        <Button size="md" variant="secondary" onPress={() => setChanged(!changed)}>
          Change everything
        </Button>
        <Label>Alert</Label>
        <View className="gap-3">
          <Alert
            open={!changed}
            onOpenChange={(shown) => setChanged(!shown)}
            appear={false}
            collapseGap={12}
            title="Your trial ends soon"
            description="Pick a plan to keep your projects."
            action={<Button variant="secondary">See plans</Button>}
          />
          <Alert
            variant="card"
            tone={changed ? 'success' : 'warning'}
            appear={false}
            closeButton={false}
            title={changed ? 'Back online' : 'You are offline'}
            description={changed ? undefined : 'Changes are kept on this device for now.'}
          />
        </View>
        <Label>Progress</Label>
        <ProgressBar value={value} aria-label="Upload" />
        <View className="flex-row items-center gap-4">
          <ProgressCircle value={value} aria-label="Storage" />
          <ProgressCircle
            value={value}
            size="lg"
            tone={changed ? 'danger' : 'accent'}
            caption={changed ? 'almost full' : 'used'}
            aria-label="Storage"
          />
        </View>
        <Label>Spinner</Label>
        <View className="flex-row items-center gap-4">
          {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
            <Spinner key={size} size={size} />
          ))}
        </View>
        <Label>Skeleton</Label>
        <SkeletonContent
          loading={!changed}
          loadingLabel={null}
          skeleton={
            <View className="flex-row gap-3">
              <Skeleton shape="circle" />
              <View className="flex-1 justify-center gap-2">
                <Skeleton shape="title" />
                <Skeleton />
              </View>
            </View>
          }
        >
          <View className="gap-1">
            <Text size="lg" weight="semibold">
              Sam Carter
            </Text>
            <Text size="md" tone="muted">
              Joined the team in March and looks after the reports.
            </Text>
          </View>
        </SkeletonContent>
        <Label>Empty state</Label>
        <EmptyState
          density={changed ? 'default' : 'compact'}
          variant={changed ? 'error' : 'no-data'}
          title={changed ? 'Could not load' : 'No documents yet'}
          description={changed ? 'Check your connection and try again.' : 'They show up here.'}
          action={<Button size="md">{changed ? 'Try again' : 'New document'}</Button>}
        />
      </Card>
    </View>
  );
}
