import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSubscription, PLANS } from '@/lib/subscription';

export default function BlockedScreen() {
    const router = useRouter();
    const { getTrialDaysRemaining, subscription } = useSubscription();

    const handleUpgrade = () => {
        router.push('/(stack)/facturacao');
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                {/* Icon */}
                <View style={styles.iconContainer}>
                    <FontAwesome name="lock" size={48} color="#ef4444" />
                </View>

                {/* Title */}
                <Text style={styles.title}>Período de Teste Expirado</Text>

                {/* Message */}
                <Text style={styles.message}>
                    O seu período de teste de 7 dias terminou.{'\n'}
                    Para continuar a usar a app, escolha um plano.
                </Text>

                {/* Plans Preview */}
                <View style={styles.plansContainer}>
                    <Text style={styles.plansTitle}>Planos disponíveis:</Text>
                    {PLANS.filter(p => p.id !== 'trial').slice(0, 3).map(plan => (
                        <View key={plan.id} style={styles.planItem}>
                            <Text style={styles.planName}>{plan.name}</Text>
                            <Text style={styles.planPrice}>
                                {plan.pricing.monthly > 0
                                    ? `${plan.pricing.monthly} MZN/mês`
                                    : 'Contacte-nos'
                                }
                            </Text>
                        </View>
                    ))}
                </View>

                {/* Upgrade Button */}
                <Pressable
                    style={({ pressed }) => [
                        styles.upgradeButton,
                        pressed && styles.upgradeButtonPressed,
                    ]}
                    onPress={handleUpgrade}
                >
                    <FontAwesome name="arrow-right" size={16} color="#fff" />
                    <Text style={styles.upgradeButtonText}>Ver Planos e Subscrever</Text>
                </Pressable>

                {/* Support */}
                <Text style={styles.supportText}>
                    Precisa de ajuda? Contacte-nos via WhatsApp
                </Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    iconContainer: {
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: '#fee2e2',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 12,
        textAlign: 'center',
    },
    message: {
        fontSize: 16,
        color: '#6b7280',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 32,
    },
    plansContainer: {
        width: '100%',
        backgroundColor: '#f9fafb',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    plansTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 12,
    },
    planItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    planName: {
        fontSize: 16,
        fontWeight: '500',
        color: '#111827',
    },
    planPrice: {
        fontSize: 14,
        color: '#22c55e',
        fontWeight: '600',
    },
    upgradeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#22c55e',
        paddingVertical: 16,
        paddingHorizontal: 32,
        borderRadius: 12,
        gap: 8,
        width: '100%',
    },
    upgradeButtonPressed: {
        backgroundColor: '#16a34a',
    },
    upgradeButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    supportText: {
        fontSize: 14,
        color: '#9ca3af',
        marginTop: 16,
        textAlign: 'center',
    },
});
