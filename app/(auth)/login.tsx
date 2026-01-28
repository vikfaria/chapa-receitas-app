import { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, router } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useAuth } from '@/lib/auth';

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { signIn } = useAuth();

    const handleLogin = async () => {
        if (!email || !password) {
            setError('Por favor preencha todos os campos');
            return;
        }

        setLoading(true);
        setError(null);

        const { error } = await signIn(email, password);

        if (error) {
            setError('Email ou senha incorrectos');
        } else {
            router.replace('/(tabs)');
        }

        setLoading(false);
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Logo/Header */}
                    <View style={{ alignItems: 'center', marginBottom: 40 }}>
                        <View style={{
                            width: 80,
                            height: 80,
                            borderRadius: 20,
                            backgroundColor: '#22c55e',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: 16,
                        }}>
                            <FontAwesome name="car" size={36} color="#ffffff" />
                        </View>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: '#111827' }}>
                            Chapa & Receitas
                        </Text>
                        <Text style={{ fontSize: 16, color: '#6b7280', marginTop: 4 }}>
                            Entra na tua conta
                        </Text>
                    </View>

                    {/* Error message */}
                    {error && (
                        <View style={{
                            backgroundColor: '#fee2e2',
                            padding: 12,
                            borderRadius: 8,
                            marginBottom: 16,
                            flexDirection: 'row',
                            alignItems: 'center',
                        }}>
                            <FontAwesome name="exclamation-circle" size={16} color="#991b1b" />
                            <Text style={{ color: '#991b1b', marginLeft: 8 }}>{error}</Text>
                        </View>
                    )}

                    {/* Email input */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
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
                                autoCorrect={false}
                                value={email}
                                onChangeText={setEmail}
                            />
                        </View>
                    </View>

                    {/* Password input */}
                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                            Senha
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
                                <FontAwesome name="lock" size={20} color="#6b7280" />
                            </View>
                            <TextInput
                                style={{ flex: 1, padding: 14, fontSize: 16 }}
                                placeholder="••••••••"
                                placeholderTextColor="#9ca3af"
                                secureTextEntry={!showPassword}
                                value={password}
                                onChangeText={setPassword}
                            />
                            <Pressable
                                onPress={() => setShowPassword(!showPassword)}
                                style={{ padding: 14 }}
                            >
                                <FontAwesome
                                    name={showPassword ? 'eye-slash' : 'eye'}
                                    size={18}
                                    color="#6b7280"
                                />
                            </Pressable>
                        </View>
                    </View>

                    {/* Forgot password */}
                    <Link href="/(auth)/forgot-password" asChild>
                        <Pressable style={{ alignSelf: 'flex-end', marginBottom: 24 }}>
                            <Text style={{ color: '#22c55e', fontSize: 14, fontWeight: '500' }}>
                                Esqueci a senha
                            </Text>
                        </Pressable>
                    </Link>

                    {/* Login button */}
                    <Pressable
                        onPress={handleLogin}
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
                                Entrar
                            </Text>
                        )}
                    </Pressable>

                    {/* Register link */}
                    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
                        <Text style={{ color: '#6b7280', fontSize: 14 }}>
                            Ainda não tens conta?{' '}
                        </Text>
                        <Link href="/register" asChild>
                            <Pressable>
                                <Text style={{ color: '#22c55e', fontSize: 14, fontWeight: '600' }}>
                                    Criar conta
                                </Text>
                            </Pressable>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
