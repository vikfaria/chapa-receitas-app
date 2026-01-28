import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import 'react-native-reanimated';
import '../global.css';

import { useColorScheme } from '@/components/useColorScheme';
import { AuthProvider, useAuth } from '@/lib/auth';
import { OfflineProvider } from '@/lib/offline';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(auth)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

function NotificationInitializer() {
  const { session } = useAuth();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (session && !initialized) {
      // Importar dinamicamente para evitar erros em web
      import('@/lib/notifications').then(async (notifications) => {
        console.log('[NotificationInitializer] Registering for push notifications...');
        await notifications.registerForPushNotificationsAsync();
        setInitialized(true);
      }).catch(err => {
        console.log('[NotificationInitializer] Notifications not available:', err.message);
      });
    }
  }, [session, initialized]);

  return null;
}

function ProtectedRouteGuard({ children }: { children: React.ReactNode }) {
  const { session, loading, user } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!session && !inAuthGroup) {
      // Redirecionar para login se não autenticado
      router.replace('/(auth)/login');
    } else if (session && inAuthGroup) {
      // Redirecionar para app se já autenticado
      router.replace('/(tabs)');
    }
  }, [session, loading, segments]);

  return (
    <>
      <NotificationInitializer />
      {children}
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <AuthProvider>
      <OfflineProvider>
        <RootLayoutNav />
      </OfflineProvider>
    </AuthProvider>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <ProtectedRouteGuard>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(stack)" />
          <Stack.Screen name="(admin)" />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
        </Stack>
      </ProtectedRouteGuard>
    </ThemeProvider>
  );
}
