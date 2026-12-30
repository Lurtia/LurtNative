import {
  FilePickerProvider,
  Heading,
  IconButton,
  KeyboardAwareScrollView,
  Text,
  useThemeName,
} from '@lurtia/lurt-native';
import { expoFilePicker } from '@lurtia/lurt-native/expo-pickers';
import { ChevronLeft, Moon } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';

import type { ShowcaseParams } from '../params';
import { sections } from './sections';

const picker = expoFilePicker();

/**
 * The form controls. `section=slider,toggle` shows only those, for a picture or
 * a recording of them.
 */
export function FormsScreen({ params, onBack }: { params: ShowcaseParams; onBack: () => void }) {
  const theme = useThemeName();
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width >= 700;
  const only = params.section?.split(',').filter((name) => name in sections);
  const names = only?.length ? only : Object.keys(sections);
  // A tablet has room for two columns.
  const columns = wide
    ? [names.filter((_, index) => index % 2 === 0), names.filter((_, index) => index % 2 === 1)]
    : [names];

  return (
    <FilePickerProvider picker={picker}>
      <View className="flex-1" style={{ paddingTop: insets.top }}>
        {/* Keeps the lower fields above the keyboard on Android too. */}
        <KeyboardAwareScrollView
          contentContainerStyle={{
            paddingTop: 16,
            paddingBottom: insets.bottom + 32,
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
          }}
        >
          <View className="w-full max-w-5xl gap-6 self-center">
            <View className="flex-row items-center gap-3">
              <IconButton variant="ghost-neutral" aria-label="Back" onPress={onBack}>
                <ChevronLeft />
              </IconButton>
              <Heading level="h3" className="flex-1">
                Forms
              </Heading>
              <IconButton
                variant={theme === 'dark' ? 'soft' : 'ghost-neutral'}
                aria-label="Dark mode"
                aria-pressed={theme === 'dark'}
                onPress={() => Uniwind.setTheme(theme === 'dark' ? 'light' : 'dark')}
              >
                <Moon />
              </IconButton>
            </View>
            <View className={wide ? 'flex-row items-start gap-6' : 'gap-6'}>
              {columns.map((column, index) => (
                <View key={index} className={wide ? 'flex-1 gap-6' : 'gap-6'}>
                  {column.map((name) => {
                    const [title, Examples] = sections[name] as [string, ComponentType];
                    return (
                      <View key={name} className="gap-3">
                        <Text size="sm" weight="semibold" tone="muted">
                          {title}
                        </Text>
                        <Examples />
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
        </KeyboardAwareScrollView>
      </View>
    </FilePickerProvider>
  );
}
