import { useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';

export default function ForgotPasswordScreen() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { resetPassword } = useAuth();

    const handleReset = async () => {
        if (!email.trim() || !email.includes('@')) {
            Alert.alert('Erro', 'Introduza um email válido');
            return;
        }

        setLoading(true);
        const { error } = await resetPassword(email);
        setLoading(false);

        if (error) {
            Alert.alert('Erro', 'Não foi possível enviar o email. Verifique se o endereço está correcto.');
        } else {
            Alert.alert(
                'Email enviado',
                'Verifique a sua caixa de entrada para redefinir a senha.',
                [{ text: 'OK', onPress: () => router.back() }]
            );
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
                    <Pressable onPress={() => router.back()} style={{ marginBottom: 32 }}>
                        <FontAwesome name="arrow-left" size={20} color="#111827" />
                    </Pressable>

                    <Text style={{ fontSize: 28, fontWeight: '700', color: '#111827', marginBottom: 8 }}>
                        Recuperar Senha
                    </Text>
                    <Text style={{ fontSize: 16, color: '#6b7280', marginBottom: 32 }}>
                        Introduza o seu email para receber um link de recuperação.
                    </Text>

                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>
                            Email
                        </Text>
                        <View style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: '#e5e7eb',
                            borderRadius: 12,
                            backgroundColor: '#f9fafb',
                        }}>
                            <View style={{ padding: 14 }}>
                                <FontAwesome name="envelope-o" size={18} color="#6b7280" />
                            </View>
                            <TextInput
                                style={{ flex: 1, padding: 14, fontSize: 16 }}
                                placeholder="nome@exemplo.com"
                                placeholderTextColor="#9ca3af"
                                keyboardType="email-address"
                                autoCapitalize="none"
                                value={email}
                                onChangeText={setEmail}
                            />
                        </View>
                    </View>

                    <Pressable
                        onPress={handleReset}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: pressed || loading ? '#16a34a' : '#22c55e',
                            borderRadius: 12,
                            padding: 16,
                            alignItems: 'center',
                            opacity: loading ? 0.7 : 1,
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>
                                Enviar Link
                            </Text>
                        )}
                    </Pressable>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
