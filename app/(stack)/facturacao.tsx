import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useSubscription, PLANS } from '@/lib/subscription';

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('pt-MZ');
}

function PlanCard({
    plan,
    isCurrentPlan,
    onSelect,
}: {
    plan: typeof PLANS[0];
    isCurrentPlan: boolean;
    onSelect: () => void;
}) {
    return (
        <View style={{
            backgroundColor: isCurrentPlan ? '#dcfce7' : '#ffffff',
            borderRadius: 16,
            padding: 20,
            marginBottom: 12,
            borderWidth: 2,
            borderColor: isCurrentPlan ? '#22c55e' : plan.recommended ? '#3b82f6' : '#e5e7eb',
        }}>
            {plan.recommended && !isCurrentPlan && (
                <View style={{
                    position: 'absolute',
                    top: -10,
                    right: 16,
                    backgroundColor: '#3b82f6',
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 12,
                }}>
                    <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '600' }}>RECOMENDADO</Text>
                </View>
            )}

            {isCurrentPlan && (
                <View style={{
                    position: 'absolute',
                    top: -10,
                    right: 16,
                    backgroundColor: '#22c55e',
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 12,
                }}>
                    <Text style={{ color: '#ffffff', fontSize: 11, fontWeight: '600' }}>ACTUAL</Text>
                </View>
            )}

            <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{plan.name}</Text>

            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
                <Text style={{ fontSize: 32, fontWeight: '700', color: '#111827' }}>
                    {plan.price === 0 ? 'Grátis' : formatMZN(plan.price)}
                </Text>
                {plan.price > 0 && (
                    <Text style={{ fontSize: 14, color: '#6b7280', marginLeft: 4 }}>{plan.period}</Text>
                )}
            </View>

            <View style={{ marginTop: 16 }}>
                {plan.features.map((feature, i) => (
                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                        <FontAwesome name="check" size={12} color="#22c55e" />
                        <Text style={{ marginLeft: 8, fontSize: 14, color: '#374151' }}>{feature}</Text>
                    </View>
                ))}
            </View>

            {!isCurrentPlan && (
                <Pressable
                    onPress={onSelect}
                    style={({ pressed }) => ({
                        marginTop: 16,
                        backgroundColor: pressed ? (plan.recommended ? '#1d4ed8' : '#16a34a') : (plan.recommended ? '#3b82f6' : '#22c55e'),
                        borderRadius: 12,
                        padding: 14,
                        alignItems: 'center',
                    })}
                >
                    <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 15 }}>
                        {plan.price === 0 ? 'Seleccionar' : 'Começar Trial 14 dias'}
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

function PaymentItem({ payment }: { payment: any }) {
    const statusConfig = {
        completed: { color: '#22c55e', label: 'Pago', icon: 'check-circle' },
        pending: { color: '#f59e0b', label: 'Pendente', icon: 'clock-o' },
        failed: { color: '#ef4444', label: 'Falhou', icon: 'times-circle' },
    }[payment.status as string] || { color: '#6b7280', label: payment.status, icon: 'question' };

    return (
        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: '#f3f4f6',
        }}>
            <View style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: `${statusConfig.color}20`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
            }}>
                <FontAwesome name={statusConfig.icon as any} size={16} color={statusConfig.color} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827' }}>
                    {formatMZN(payment.amount)}
                </Text>
                <Text style={{ fontSize: 12, color: '#6b7280' }}>
                    {formatDate(payment.payment_date)} • {payment.payment_method}
                </Text>
            </View>
            <View style={{
                backgroundColor: `${statusConfig.color}20`,
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 8,
            }}>
                <Text style={{ fontSize: 11, color: statusConfig.color, fontWeight: '600' }}>
                    {statusConfig.label}
                </Text>
            </View>
        </View>
    );
}

export default function FacturacaoScreen() {
    const router = useRouter();
    const [showPlans, setShowPlans] = useState(false);

    const {
        subscription,
        payments,
        loading,
        getCurrentPlan,
        isTrialActive,
        getTrialDaysRemaining,
        getDaysUntilRenewal,
        isActive,
        selectPlan,
    } = useSubscription();

    const currentPlan = getCurrentPlan();
    const trialActive = isTrialActive();
    const trialDays = getTrialDaysRemaining();
    const renewalDays = getDaysUntilRenewal();
    const active = isActive();

    const handleSelectPlan = async (planId: string) => {
        Alert.alert(
            'Mudar de plano',
            planId === 'free'
                ? 'Tens a certeza que queres mudar para o plano gratuito?'
                : 'Vais começar um trial de 14 dias. Continuar?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Confirmar',
                    onPress: async () => {
                        const { error } = await selectPlan(planId);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível alterar o plano');
                        } else {
                            setShowPlans(false);
                            Alert.alert('Sucesso', 'Plano actualizado!');
                        }
                    },
                },
            ]
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#22c55e" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            {/* Header */}
            <View style={{
                backgroundColor: '#ffffff',
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <Pressable onPress={() => router.back()} style={{ marginRight: 16 }}>
                    <FontAwesome name="arrow-left" size={20} color="#111827" />
                </Pressable>
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Facturação</Text>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {/* Current Plan Card */}
                <View style={{
                    backgroundColor: active ? '#22c55e' : '#ef4444',
                    borderRadius: 16,
                    padding: 24,
                    marginBottom: 20,
                }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <View>
                            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>Plano actual</Text>
                            <Text style={{ color: '#ffffff', fontSize: 28, fontWeight: '700', marginTop: 4 }}>
                                {currentPlan.name}
                            </Text>
                        </View>
                        <View style={{
                            backgroundColor: 'rgba(255,255,255,0.2)',
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                            borderRadius: 12,
                        }}>
                            <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '600' }}>
                                {trialActive ? 'TRIAL' : active ? 'ACTIVO' : 'EXPIRADO'}
                            </Text>
                        </View>
                    </View>

                    {trialActive && (
                        <View style={{ marginTop: 16 }}>
                            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Trial termina em</Text>
                            <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '600' }}>
                                {trialDays} dias
                            </Text>
                        </View>
                    )}

                    {subscription && !trialActive && active && (
                        <View style={{ marginTop: 16 }}>
                            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>Próxima renovação</Text>
                            <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '600' }}>
                                {renewalDays} dias • {formatMZN(subscription.amount)}
                            </Text>
                        </View>
                    )}

                    <Pressable
                        onPress={() => setShowPlans(!showPlans)}
                        style={{
                            marginTop: 20,
                            backgroundColor: 'rgba(255,255,255,0.2)',
                            borderRadius: 12,
                            padding: 14,
                            alignItems: 'center',
                        }}
                    >
                        <Text style={{ color: '#ffffff', fontWeight: '600' }}>
                            {showPlans ? 'Esconder planos' : 'Ver todos os planos'}
                        </Text>
                    </Pressable>
                </View>

                {/* Plans */}
                {showPlans && (
                    <>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#6b7280', marginBottom: 12 }}>
                            ESCOLHER PLANO
                        </Text>
                        {PLANS.map(plan => (
                            <PlanCard
                                key={plan.id}
                                plan={plan}
                                isCurrentPlan={currentPlan.id === plan.id}
                                onSelect={() => handleSelectPlan(plan.id)}
                            />
                        ))}
                    </>
                )}

                {/* Payment History */}
                {payments.length > 0 && (
                    <View style={{ marginTop: 8 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#6b7280', marginBottom: 12 }}>
                            HISTÓRICO DE PAGAMENTOS
                        </Text>
                        <View style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: 12 }}>
                            {payments.map(payment => (
                                <PaymentItem key={payment.id} payment={payment} />
                            ))}
                        </View>
                    </View>
                )}

                {/* Payment Methods Info */}
                <View style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 12,
                    padding: 16,
                    marginTop: 20,
                }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 12 }}>
                        Métodos de Pagamento
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {['M-Pesa', 'e-Mola', 'Cartão', 'Transferência'].map(method => (
                            <View key={method} style={{
                                backgroundColor: '#f3f4f6',
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 8,
                            }}>
                                <Text style={{ fontSize: 13, color: '#374151' }}>{method}</Text>
                            </View>
                        ))}
                    </View>
                    <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 12 }}>
                        Para efectuar pagamentos, contacte-nos via WhatsApp ou email.
                    </Text>
                </View>

                {/* Footer */}
                <Text style={{ textAlign: 'center', color: '#9ca3af', fontSize: 11, marginTop: 24 }}>
                    Dúvidas? Contacte suporte@chapaereceitas.co.mz
                </Text>
            </ScrollView>
        </SafeAreaView>
    );
}
