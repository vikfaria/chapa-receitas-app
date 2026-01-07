import { Stack } from 'expo-router';

export default function StackLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
            }}
        >
            <Stack.Screen name="dividas" />
            <Stack.Screen name="relatorios" />
            <Stack.Screen name="custos" />
            <Stack.Screen name="calendario" />
            <Stack.Screen name="carteira" />
            <Stack.Screen name="config" />
            <Stack.Screen name="facturacao" />
        </Stack>
    );
}
