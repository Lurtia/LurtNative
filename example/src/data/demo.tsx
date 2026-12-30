import { Card, Heading } from '@lurtia/lurt-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

/** A titled card with one thing to look at. */
export function Demo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Heading level="h5">{title}</Heading>
      <Card className="gap-4">{children}</Card>
    </View>
  );
}

export const Row = ({ children }: { children: ReactNode }) => (
  <View className="flex-row flex-wrap items-center gap-2">{children}</View>
);
