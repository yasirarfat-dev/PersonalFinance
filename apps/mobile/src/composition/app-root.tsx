import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nextProvider } from 'react-i18next';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';

import { ThemeProvider, themes, type SchemeName } from '@pf/ui';

import { bootstrap, type AppServices } from './bootstrap';
import { AppErrorBoundary } from './error-boundary';

void SplashScreen.preventAutoHideAsync();

const flexOne = { flex: 1 } as const;
const DEFAULT_SCHEME: SchemeName = 'dark';

/** Composition root: services, providers and the root navigator. The only place that wires adapters to ports. */
export function AppRoot() {
  const [services, setServices] = useState<AppServices | null>(null);
  // F-PLAT-10 adds the Appearance setting (dark · light · follow system).
  const scheme: SchemeName = DEFAULT_SCHEME;
  const { colors } = themes[scheme];

  useEffect(() => {
    let cancelled = false;
    void bootstrap().then((ready) => {
      if (!cancelled) setServices(ready);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.bg);
  }, [colors.bg]);

  useEffect(() => {
    if (services !== null) void SplashScreen.hideAsync();
  }, [services]);

  if (services === null) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.bg,
      card: colors.bg,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <GestureHandlerRootView style={flexOne}>
      <SafeAreaProvider>
        <I18nextProvider i18n={services.i18n}>
          <ThemeProvider scheme={scheme}>
            <NavigationThemeProvider value={navigationTheme}>
              <AppErrorBoundary>
                <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen
                    name="capture"
                    options={{
                      presentation: 'formSheet',
                      sheetAllowedDetents: [0.56, 1],
                      sheetCornerRadius: themes[scheme].radius.xl,
                      sheetGrabberVisible: true,
                    }}
                  />
                  <Stack.Screen name="dev/design-system" />
                </Stack>
              </AppErrorBoundary>
            </NavigationThemeProvider>
          </ThemeProvider>
        </I18nextProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
