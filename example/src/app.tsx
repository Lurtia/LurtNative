import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { LurtProvider, useThemeName } from '@lurtia/lurt-native';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { Uniwind } from 'uniwind';

import '../global.css';
import { DataScreen } from './data/screen';
import { FormsScreen } from './forms/screen';
import './quiet';
import { NavigationHost } from './navigation';
import { useShowcaseParams } from './params';
import { RichScreen } from './rich/rich-screen';
import { Showcase } from './showcase';
import { Storybook } from './storybook';
import { Transition } from './transition';

export default function App() {
  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-Medium': Inter_500Medium,
    'Inter-SemiBold': Inter_600SemiBold,
  });
  const params = useShowcaseParams();
  const theme = useThemeName();
  // Opened or closed by hand; until then, as the link says.
  const [pressed, setStorybook] = useState<boolean | null>(null);
  const storybook = pressed ?? params.open === 'storybook';
  const [pressedData, setData] = useState<boolean | null>(null);
  const data = pressedData ?? params.open === 'data';
  const [chosen, setForms] = useState<boolean | null>(null);
  const forms = chosen ?? params.screen === 'forms';

  const [richPressed, setRich] = useState<boolean | null>(null);
  const rich = richPressed ?? params.open === 'rich';

  useEffect(() => {
    if (params.theme) Uniwind.setTheme(params.theme);
  }, [params.theme]);

  useEffect(() => {
    if (!rich) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setRich(false);
      return true;
    });
    return () => back.remove();
  }, [rich]);

  useEffect(() => {
    if (!storybook) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setStorybook(false);
      return true;
    });
    return () => back.remove();
  }, [storybook]);

  return (
    <LurtProvider toast={{ position: 'bottom-center' }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <View className="flex-1 bg-bg">
        {!fontsLoaded ? null : (
          <LayoutAnimationConfig skipEntering>
            <Transition
              name={
                storybook
                  ? 'storybook'
                  : rich
                    ? 'rich'
                    : data
                      ? 'data'
                      : forms
                        ? 'forms'
                        : 'showcase'
              }
            >
              {storybook ? (
                <Storybook onClose={() => setStorybook(false)} />
              ) : rich ? (
                <RichScreen section={params.section} onClose={() => setRich(false)} />
              ) : data ? (
                <DataScreen section={params.section} onClose={() => setData(false)} />
              ) : forms ? (
                <FormsScreen params={params} onBack={() => setForms(false)} />
              ) : (
                <NavigationHost open={params.open}>
                  <Showcase
                    params={params}
                    onData={() => setData(true)}
                    onForms={() => setForms(true)}
                    onStorybook={() => setStorybook(true)}
                    onRich={() => setRich(true)}
                  />
                </NavigationHost>
              )}
            </Transition>
          </LayoutAnimationConfig>
        )}
      </View>
    </LurtProvider>
  );
}
