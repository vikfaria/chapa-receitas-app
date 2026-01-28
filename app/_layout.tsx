import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import * as Linking from 'expo-linking';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import BlockedScreen from '@/components/BlockedScreen';
import { AuthProvider, useAuth } from '@/lib/auth';
import { OfflineProvider } from '@/lib/offline';
import { useSubscription } from '@/lib/subscription';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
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

// Handles deep links from payment return and syncs subscription
function PaymentSyncHandler() {
  const { fetchSubscription, subscription, checkPendingPayment } = useSubscription();
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePaymentReturn = useCallback(async (url: string) => {
    // Prevent double processing
    if (isProcessing) return;

    console.log('[PaymentSync] Deep link received:', url);

    if (url.includes('payment/complete')) {
      setIsProcessing(true);

      // Parse status from URL
      const urlObj = new URL(url);
      const status = urlObj.searchParams.get('status');
      const isFailed = status === 'failed';

      console.log('[PaymentSync] Payment status:', status);

      if (isFailed) {
        // Payment failed - show error and navigate to billing
        Alert.alert(
          '❌ Pagamento Falhado',
          'Não foi possível processar o seu pagamento. Pode tentar novamente na secção de Facturação.',
          [
            {
              text: 'Ir para Facturação',
              onPress: () => {
                setIsProcessing(false);
                router.push('/(stack)/facturacao');
              },
            },
            {
              text: 'Voltar',
              onPress: () => setIsProcessing(false),
              style: 'cancel',
            },
          ]
        );
        return;
      }

      // Payment success - sync subscription with polling
      console.log('[PaymentSync] Payment success detected, syncing...');

      // Poll for subscription update (webhook might take a few seconds)
      let attempts = 0;
      const maxAttempts = 10;
      const pollInterval = 2000; // 2 seconds

      const pollSubscription = async () => {
        attempts++;
        console.log(`[PaymentSync] Polling attempt ${attempts}/${maxAttempts}`);

        await fetchSubscription();

        // Check if subscription is now active
        if (subscription?.status === 'active') {
          console.log('[PaymentSync] Subscription activated!');
          Alert.alert(
            '✅ Subscrição Activada!',
            'O seu pagamento foi confirmado. Agora tem acesso a todas as funcionalidades do seu plano.',
            [
              {
                text: 'Continuar',
                onPress: () => {
                  setIsProcessing(false);
                  router.replace('/(tabs)');
                },
              },
            ]
          );
          return;
        }

        if (attempts < maxAttempts) {
          // Continue polling
          setTimeout(pollSubscription, pollInterval);
        } else {
          // Max attempts reached - show message anyway
          console.log('[PaymentSync] Max polling attempts reached');
          Alert.alert(
            '⏳ Processando...',
            'O seu pagamento está a ser processado. A subscrição será activada em breve.',
            [
              {
                text: 'OK',
                onPress: () => {
                  setIsProcessing(false);
                  router.replace('/(tabs)');
                },
              },
            ]
          );
        }
      };

      // Start polling after initial delay
      setTimeout(pollSubscription, pollInterval);
    }
  }, [fetchSubscription, subscription, router, isProcessing]);

  useEffect(() => {
    // Handle initial URL (app opened via deep link)
    Linking.getInitialURL().then((url) => {
      if (url) {
        handlePaymentReturn(url);
      }
    });

    // Listen for deep links while app is running
    const linkSubscription = Linking.addEventListener('url', (event) => {
      handlePaymentReturn(event.url);
    });

    return () => linkSubscription.remove();
  }, [handlePaymentReturn]);

  return null;
}

function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const { isBlocked, loading } = useSubscription();
  const segments = useSegments();

  // Don't block auth routes or facturacao (billing) screen
  const inAuthGroup = segments[0] === '(auth)';
  const inFacturacao = segments.includes('facturacao' as never);

  // Show blocked screen if subscription is blocked and not in allowed routes
  if (!loading && isBlocked() && !inAuthGroup && !inFacturacao) {
    return <BlockedScreen />;
  }

  return <>{children}</>;
}

function ProtectedRouteGuard({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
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
      <PaymentSyncHandler />
      <SubscriptionGuard>
        {children}
      </SubscriptionGuard>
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
