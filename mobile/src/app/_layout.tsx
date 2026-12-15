import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Alata_400Regular } from '@expo-google-fonts/alata';
import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from '@expo-google-fonts/instrument-sans';
import {
  SplineSansMono_400Regular,
  SplineSansMono_500Medium,
} from '@expo-google-fonts/spline-sans-mono';
import { SECONDARY_STACK_ROUTES } from '@/navigation/routes';
import { FontFallbackProvider } from '@/theme/FontContext';
import {
  colors,
  fontFamilies,
  resolveFontFamily,
  resolveFontReadyState,
} from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const FONT_LOAD_TIMEOUT_MS = 3000;

export default function RootLayout(): React.ReactElement {
  const [fontsLoaded, fontError] = useFonts({
    [fontFamilies.body]: Alata_400Regular,
    [fontFamilies.headingRegular]: InstrumentSans_400Regular,
    [fontFamilies.headingMedium]: InstrumentSans_500Medium,
    [fontFamilies.headingSemiBold]: InstrumentSans_600SemiBold,
    [fontFamilies.headingBold]: InstrumentSans_700Bold,
    [fontFamilies.monoRegular]: SplineSansMono_400Regular,
    [fontFamilies.monoMedium]: SplineSansMono_500Medium,
  });

  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      return;
    }
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, FONT_LOAD_TIMEOUT_MS);

    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  const { isReady, usingFallback } = resolveFontReadyState({
    fontsLoaded,
    fontError,
    timedOut,
  });

  useEffect(() => {
    if (isReady) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [isReady]);

  if (!isReady) {
    return <View style={styles.splashPlaceholder} />;
  }

  return (
    <SafeAreaProvider>
      <FontFallbackProvider usingFallback={usingFallback}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: colors.light.background,
            },
            headerTintColor: colors.light.primary,
            headerTitleStyle: {
              fontFamily: resolveFontFamily('headingSemiBold', usingFallback),
              fontSize: 18,
              color: colors.light.ink,
            },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: {
              backgroundColor: colors.light.background,
            },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {SECONDARY_STACK_ROUTES.map((route) => (
            <Stack.Screen
              key={route.name}
              name={route.name}
              options={{ title: route.title }}
            />
          ))}
        </Stack>
      </FontFallbackProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashPlaceholder: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
});
