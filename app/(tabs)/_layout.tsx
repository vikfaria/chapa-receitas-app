import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { useColorScheme } from '@/components/useColorScheme';
import { OfflineBanner } from '@/components/OfflineBanner';

// Cores do sistema
const Colors = {
  light: {
    tint: '#22c55e', // Verde primário
    tabIconDefault: '#6b7280',
    tabIconSelected: '#22c55e',
    background: '#ffffff',
  },
  dark: {
    tint: '#4ade80',
    tabIconDefault: '#9ca3af',
    tabIconSelected: '#4ade80',
    background: '#111827',
  },
};

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={24} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();

  // Calcular padding bottom baseado no safe area
  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'android' ? 10 : 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors[colorScheme ?? 'light'].background }} edges={['top']}>
      <OfflineBanner />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
          tabBarInactiveTintColor: Colors[colorScheme ?? 'light'].tabIconDefault,
          tabBarStyle: {
            backgroundColor: Colors[colorScheme ?? 'light'].background,
            borderTopWidth: 1,
            borderTopColor: colorScheme === 'dark' ? '#374151' : '#e5e7eb',
            paddingTop: 8,
            paddingBottom: bottomPadding + 8,
            height: 60 + bottomPadding,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '500',
          },
          headerStyle: {
            backgroundColor: Colors[colorScheme ?? 'light'].background,
          },
          headerTintColor: colorScheme === 'dark' ? '#f9fafb' : '#111827',
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Início',
            tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
            headerTitle: 'Chapa & Receitas',
          }}
        />
        <Tabs.Screen
          name="entregas"
          options={{
            title: 'Entregas',
            tabBarIcon: ({ color }) => <TabBarIcon name="money" color={color} />,
            headerTitle: 'Entregas',
          }}
        />
        <Tabs.Screen
          name="viaturas"
          options={{
            title: 'Viaturas',
            tabBarIcon: ({ color }) => <TabBarIcon name="car" color={color} />,
            headerTitle: 'Frota',
          }}
        />
        <Tabs.Screen
          name="revisao"
          options={{
            title: 'Revisão',
            tabBarIcon: ({ color }) => <TabBarIcon name="wrench" color={color} />,
            headerTitle: 'Manutenção',
          }}
        />
        <Tabs.Screen
          name="mais"
          options={{
            title: 'Mais',
            tabBarIcon: ({ color }) => <TabBarIcon name="ellipsis-h" color={color} />,
            headerTitle: 'Mais Opções',
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}
