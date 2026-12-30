import { Card, Heading, IconButton } from '@lurtia/lurt-native';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** A screen of the examples: a way back, a title and the content below. */
export function Screen({
  title,
  onBack,
  children,
}: {
  title: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1" style={{ paddingTop: insets.top }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: 8,
          paddingBottom: insets.bottom + 32,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        }}
      >
        <View className="w-full max-w-2xl gap-4 self-center">
          <View className="flex-row items-center gap-3">
            <IconButton variant="secondary" aria-label="Back" onPress={onBack}>
              <ArrowLeft />
            </IconButton>
            <Heading level="h3" className="min-w-0 flex-1">
              {title}
            </Heading>
          </View>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

export function Demo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Heading level="h6">{title}</Heading>
      <Card className="gap-4">{children}</Card>
    </View>
  );
}
