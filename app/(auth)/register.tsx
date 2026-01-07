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
import { supabase } from '@/lib/supabase';

type Step = 1 | 2 | 'success';

export default function RegisterScreen() {
    const [step, setStep] = useState<Step>(1);

    // Step 1: Account
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    // Step 2: First vehicle + driver + route
    const [placa, setPlaca] = useState('');
    const [motorista, setMotorista] = useState('');
    const [valorDiario, setValorDiario] = useState('');
    const [rotaNome, setRotaNome] = useState('');
    const [rotaOrigem, setRotaOrigem] = useState('');
    const [rotaDestino, setRotaDestino] = useState('');

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { signUp } = useAuth();

    const validateStep1 = () => {
        if (!name.trim()) {
            setError('Por favor insira o seu nome');
            return false;
        }
        if (!email.trim()) {
            setError('Por favor insira o email');
            return false;
        }
        if (!password || password.length < 6) {
            setError('A senha deve ter pelo menos 6 caracteres');
            return false;
        }
        return true;
    };

    const handleNextStep = () => {
        setError(null);
        if (step === 1 && validateStep1()) {
            setStep(2);
        }
    };

    const handleRegister = async () => {
        if (!placa.trim() || !motorista.trim() || !valorDiario.trim() || !rotaNome.trim()) {
            setError('Por favor preencha todos os campos obrigatórios');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const { error: signUpError } = await signUp(email, password, { name });

            if (signUpError) {
                if (__DEV__) {
                    console.error('[register] Signup error:', signUpError);
                }
                setError(`Erro: ${signUpError.message || 'Erro desconhecido'}`);
                setLoading(false);
                return;
            }

            // Pequeno delay para garantir que a sessão está activa
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Obter o user e organização
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                setError('Erro ao obter utilizador');
                setLoading(false);
                return;
            }

            // Obter a organização criada automaticamente
            const { data: orgMember } = await supabase
                .from('organization_members')
                .select('organization_id')
                .eq('user_id', user.id)
                .single();

            if (!orgMember) {
                setStep('success');
                setTimeout(() => router.replace('/(tabs)'), 2000);
                setLoading(false);
                return;
            }

            const orgId = orgMember.organization_id;

            // Criar viatura
            const { data: vehicle, error: vehicleError } = await supabase
                .from('vehicles')
                .insert({
                    organization_id: orgId,
                    plate: placa.trim().toUpperCase(),
                    status: 'active',
                })
                .select()
                .single();

            if (vehicleError) {
                if (__DEV__) {
                    console.error('[register] Vehicle error:', vehicleError);
                }
            }

            // Criar motorista
            const { data: driver, error: driverError } = await supabase
                .from('drivers')
                .insert({
                    organization_id: orgId,
                    name: motorista.trim(),
                    status: 'active',
                })
                .select()
                .single();

            if (driverError) {
                if (__DEV__) {
                    console.error('[register] Driver error:', driverError);
                }
            }

            // Criar rota
            let route = null;
            if (rotaNome.trim()) {
                const { data: routeData, error: routeError } = await supabase
                    .from('routes')
                    .insert({
                        organization_id: orgId,
                        name: rotaNome.trim(),
                        origin: rotaOrigem.trim() || null,
                        destination: rotaDestino.trim() || null,
                        default_daily_value: parseFloat(valorDiario) || null,
                        active: true,
                    })
                    .select()
                    .single();

                if (routeError) {
                    if (__DEV__) {
                        console.error('[register] Route error:', routeError);
                    }
                } else {
                    route = routeData;
                }
            }

            // Criar contrato se viátura e motorista foram criados
            if (vehicle && driver) {
                const { error: contractError } = await supabase
                    .from('contracts')
                    .insert({
                        organization_id: orgId,
                        vehicle_id: vehicle.id,
                        driver_id: driver.id,
                        route_id: route?.id || null,
                        daily_value: parseFloat(valorDiario) || 0,
                        active: true,
                    });

                if (contractError) {
                    if (__DEV__) {
                        console.error('[register] Contract error:', contractError);
                    }
                }
            }

            setStep('success');

            // Redirecionar após 2 segundos
            setTimeout(() => router.replace('/(tabs)'), 2000);

        } catch (err) {
            if (__DEV__) {
                console.error('[register] Unexpected error:', err);
            }
            setError('Erro inesperado. Tenta novamente.');
        }

        setLoading(false);
    };

    const handleSkip = async () => {
        setLoading(true);
        setError(null);

        const { error } = await signUp(email, password, { name });

        if (error) {
            setError('Erro ao criar conta. Tenta novamente.');
            setLoading(false);
        } else {
            router.replace('/(tabs)');
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, padding: 24 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Progress indicator */}
                    <View style={{ flexDirection: 'row', marginBottom: 32 }}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                            <View style={{
                                height: 4,
                                backgroundColor: '#22c55e',
                                borderRadius: 2,
                            }} />
                            <Text style={{ fontSize: 12, color: '#22c55e', marginTop: 4, fontWeight: '500' }}>
                                Conta
                            </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <View style={{
                                height: 4,
                                backgroundColor: step === 2 ? '#22c55e' : '#e5e7eb',
                                borderRadius: 2,
                            }} />
                            <Text style={{ fontSize: 12, color: step === 2 ? '#22c55e' : '#9ca3af', marginTop: 4, fontWeight: '500' }}>
                                Viatura
                            </Text>
                        </View>
                    </View>

                    {/* Header */}
                    <View style={{ marginBottom: 32 }}>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: '#111827' }}>
                            {step === 1 ? 'Criar conta' : 'Primeira viatura'}
                        </Text>
                        <Text style={{ fontSize: 16, color: '#6b7280', marginTop: 4 }}>
                            {step === 1
                                ? 'Preenche os dados para começar'
                                : 'Adiciona a tua primeira viatura'
                            }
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
                            <Text style={{ color: '#991b1b', marginLeft: 8, flex: 1 }}>{error}</Text>
                        </View>
                    )}

                    {/* Success Screen */}
                    {step === 'success' ? (
                        <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                            <View style={{
                                width: 80,
                                height: 80,
                                borderRadius: 40,
                                backgroundColor: '#dcfce7',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: 24,
                            }}>
                                <FontAwesome name="check" size={40} color="#22c55e" />
                            </View>
                            <Text style={{ fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 8 }}>
                                Conta criada!
                            </Text>
                            <Text style={{ fontSize: 16, color: '#6b7280', textAlign: 'center', marginBottom: 24 }}>
                                A tua viatura e motorista foram{'\n'}configurados com sucesso.
                            </Text>
                            <ActivityIndicator size="small" color="#22c55e" />
                            <Text style={{ fontSize: 14, color: '#9ca3af', marginTop: 8 }}>
                                A redirecionar...
                            </Text>
                        </View>
                    ) : step === 1 ? (
                        <>
                            {/* Name input */}
                            <View style={{ marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                                    Nome completo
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
                                        <FontAwesome name="user-o" size={18} color="#6b7280" />
                                    </View>
                                    <TextInput
                                        style={{ flex: 1, padding: 14, fontSize: 16 }}
                                        placeholder="O teu nome"
                                        placeholderTextColor="#9ca3af"
                                        value={name}
                                        onChangeText={setName}
                                    />
                                </View>
                            </View>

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
                            <View style={{ marginBottom: 32 }}>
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
                                        placeholder="Mínimo 6 caracteres"
                                        placeholderTextColor="#9ca3af"
                                        secureTextEntry
                                        value={password}
                                        onChangeText={setPassword}
                                    />
                                </View>
                            </View>

                            {/* Next button */}
                            <Pressable
                                onPress={handleNextStep}
                                style={({ pressed }) => ({
                                    backgroundColor: pressed ? '#16a34a' : '#22c55e',
                                    borderRadius: 12,
                                    padding: 16,
                                    alignItems: 'center',
                                })}
                            >
                                <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>
                                    Continuar
                                </Text>
                            </Pressable>
                        </>
                    ) : (
                        <>
                            {/* Vehicle plate */}
                            <View style={{ marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                                    Matrícula da viatura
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
                                        <FontAwesome name="car" size={18} color="#6b7280" />
                                    </View>
                                    <TextInput
                                        style={{ flex: 1, padding: 14, fontSize: 16 }}
                                        placeholder="ABC-123M"
                                        placeholderTextColor="#9ca3af"
                                        autoCapitalize="characters"
                                        value={placa}
                                        onChangeText={setPlaca}
                                    />
                                </View>
                            </View>

                            {/* Driver name */}
                            <View style={{ marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                                    Nome do motorista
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
                                        <FontAwesome name="user" size={18} color="#6b7280" />
                                    </View>
                                    <TextInput
                                        style={{ flex: 1, padding: 14, fontSize: 16 }}
                                        placeholder="Nome do motorista"
                                        placeholderTextColor="#9ca3af"
                                        value={motorista}
                                        onChangeText={setMotorista}
                                    />
                                </View>
                            </View>

                            {/* Daily value */}
                            <View style={{ marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>
                                    Valor diário (MZN)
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
                                        <FontAwesome name="money" size={18} color="#6b7280" />
                                    </View>
                                    <TextInput
                                        style={{ flex: 1, padding: 14, fontSize: 16 }}
                                        placeholder="5000"
                                        placeholderTextColor="#9ca3af"
                                        keyboardType="numeric"
                                        value={valorDiario}
                                        onChangeText={setValorDiario}
                                    />
                                    <Text style={{ paddingRight: 14, color: '#6b7280' }}>MZN</Text>
                                </View>
                            </View>

                            {/* Route section */}
                            <View style={{
                                marginBottom: 16,
                                padding: 16,
                                backgroundColor: '#f0fdf4',
                                borderRadius: 12,
                                borderWidth: 1,
                                borderColor: '#bbf7d0',
                            }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                                    <FontAwesome name="road" size={16} color="#22c55e" />
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#166534', marginLeft: 8 }}>
                                        Rota / Percurso
                                    </Text>
                                </View>

                                {/* Route name */}
                                <View style={{ marginBottom: 12 }}>
                                    <Text style={{ fontSize: 12, fontWeight: '500', color: '#374151', marginBottom: 4 }}>
                                        Nome da rota *
                                    </Text>
                                    <View style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        borderWidth: 1,
                                        borderColor: '#e5e7eb',
                                        borderRadius: 10,
                                        backgroundColor: '#ffffff',
                                    }}>
                                        <View style={{ padding: 12 }}>
                                            <FontAwesome name="map-marker" size={16} color="#6b7280" />
                                        </View>
                                        <TextInput
                                            style={{ flex: 1, padding: 12, fontSize: 14 }}
                                            placeholder="Ex: Maputo - Matola"
                                            placeholderTextColor="#9ca3af"
                                            value={rotaNome}
                                            onChangeText={setRotaNome}
                                        />
                                    </View>
                                </View>

                                {/* Origin and Destination */}
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 12, fontWeight: '500', color: '#374151', marginBottom: 4 }}>
                                            Origem
                                        </Text>
                                        <TextInput
                                            style={{
                                                borderWidth: 1,
                                                borderColor: '#e5e7eb',
                                                borderRadius: 10,
                                                backgroundColor: '#ffffff',
                                                padding: 12,
                                                fontSize: 14,
                                            }}
                                            placeholder="Maputo"
                                            placeholderTextColor="#9ca3af"
                                            value={rotaOrigem}
                                            onChangeText={setRotaOrigem}
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 12, fontWeight: '500', color: '#374151', marginBottom: 4 }}>
                                            Destino
                                        </Text>
                                        <TextInput
                                            style={{
                                                borderWidth: 1,
                                                borderColor: '#e5e7eb',
                                                borderRadius: 10,
                                                backgroundColor: '#ffffff',
                                                padding: 12,
                                                fontSize: 14,
                                            }}
                                            placeholder="Matola"
                                            placeholderTextColor="#9ca3af"
                                            value={rotaDestino}
                                            onChangeText={setRotaDestino}
                                        />
                                    </View>
                                </View>
                            </View>

                            {/* Buttons */}
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <Pressable
                                    onPress={() => setStep(1)}
                                    style={({ pressed }) => ({
                                        flex: 1,
                                        backgroundColor: pressed ? '#f3f4f6' : '#ffffff',
                                        borderWidth: 1,
                                        borderColor: '#e5e7eb',
                                        borderRadius: 12,
                                        padding: 16,
                                        alignItems: 'center',
                                    })}
                                >
                                    <Text style={{ color: '#374151', fontSize: 16, fontWeight: '500' }}>
                                        Voltar
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={handleRegister}
                                    disabled={loading}
                                    style={({ pressed }) => ({
                                        flex: 2,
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
                                            Criar Conta
                                        </Text>
                                    )}
                                </Pressable>
                            </View>

                            {/* Skip option */}
                            <Pressable
                                onPress={handleSkip}
                                style={{ marginTop: 16, alignItems: 'center', padding: 12 }}
                            >
                                <Text style={{ color: '#6b7280', fontSize: 14 }}>
                                    Saltar e adicionar depois
                                </Text>
                            </Pressable>
                        </>
                    )}

                    {/* Login link */}
                    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
                        <Text style={{ color: '#6b7280', fontSize: 14 }}>
                            Já tens conta?{' '}
                        </Text>
                        <Link href="/login" asChild>
                            <Pressable>
                                <Text style={{ color: '#22c55e', fontSize: 14, fontWeight: '600' }}>
                                    Entrar
                                </Text>
                            </Pressable>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
