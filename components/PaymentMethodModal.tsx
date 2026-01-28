import React, { useState } from 'react';
import {
    View,
    Text,
    Modal,
    Pressable,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type PaymentMethod = 'mpesa' | 'emola';

interface PaymentMethodModalProps {
    visible: boolean;
    onClose: () => void;
    planName: string;
    amount: number;
    cycleName: string;
    onSelectMethod: (method: PaymentMethod) => Promise<void>;
    loading?: boolean;
}

const PAYMENT_OPTIONS = [
    {
        id: 'mpesa' as PaymentMethod,
        name: 'M-Pesa',
        icon: 'mobile',
        color: '#e11d48',
        bgColor: '#ffe4e6',
        description: 'Pague com o seu número M-Pesa Vodacom',
    },
    {
        id: 'emola' as PaymentMethod,
        name: 'e-Mola',
        icon: 'credit-card',
        color: '#ea580c',
        bgColor: '#ffedd5',
        description: 'Pague com a sua conta e-Mola Movitel',
    },
];

export default function PaymentMethodModal({
    visible,
    onClose,
    planName,
    amount,
    cycleName,
    onSelectMethod,
    loading = false,
}: PaymentMethodModalProps) {
    const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
    const [processing, setProcessing] = useState(false);

    const handleSelectAndPay = async (method: PaymentMethod) => {
        setSelectedMethod(method);
        setProcessing(true);
        await onSelectMethod(method);
        setProcessing(false);
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View>
                            <Text style={styles.title}>Escolha o Pagamento</Text>
                            <Text style={styles.subtitle}>Plano {planName}</Text>
                        </View>
                        <Pressable onPress={onClose} style={styles.closeButton} disabled={processing}>
                            <FontAwesome name="times" size={20} color="#9ca3af" />
                        </Pressable>
                    </View>

                    {/* Amount */}
                    <View style={styles.amountContainer}>
                        <Text style={styles.amountLabel}>Total a pagar</Text>
                        <View style={styles.amountRow}>
                            <Text style={styles.amount}>{amount.toLocaleString()}</Text>
                            <Text style={styles.currency}> MZN</Text>
                        </View>
                        <Text style={styles.cycle}>{cycleName}</Text>
                    </View>

                    {/* Payment Methods */}
                    <View style={styles.methodsContainer}>
                        <Text style={styles.methodsTitle}>Selecione o método de pagamento:</Text>

                        {PAYMENT_OPTIONS.map((option) => (
                            <Pressable
                                key={option.id}
                                style={({ pressed }) => [
                                    styles.methodCard,
                                    pressed && styles.methodCardPressed,
                                    processing && styles.methodCardDisabled,
                                ]}
                                onPress={() => handleSelectAndPay(option.id)}
                                disabled={processing}
                            >
                                <View style={[styles.methodIconContainer, { backgroundColor: option.bgColor }]}>
                                    {processing && selectedMethod === option.id ? (
                                        <ActivityIndicator color={option.color} />
                                    ) : (
                                        <FontAwesome name={option.icon as any} size={24} color={option.color} />
                                    )}
                                </View>
                                <View style={styles.methodInfo}>
                                    <Text style={styles.methodName}>{option.name}</Text>
                                    <Text style={styles.methodDescription}>{option.description}</Text>
                                </View>
                                <FontAwesome name="chevron-right" size={16} color="#d1d5db" />
                            </Pressable>
                        ))}
                    </View>

                    {/* Security Note */}
                    <View style={styles.securityNote}>
                        <FontAwesome name="lock" size={14} color="#22c55e" />
                        <Text style={styles.securityText}>
                            Pagamento seguro via PaySuite
                        </Text>
                    </View>

                    {/* Cancel Button */}
                    <Pressable
                        style={styles.cancelButton}
                        onPress={onClose}
                        disabled={processing}
                    >
                        <Text style={styles.cancelButtonText}>Cancelar</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 32,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: '#111827',
    },
    subtitle: {
        fontSize: 14,
        color: '#6b7280',
        marginTop: 2,
    },
    closeButton: {
        padding: 8,
    },
    amountContainer: {
        backgroundColor: '#f0fdf4',
        borderRadius: 16,
        padding: 20,
        alignItems: 'center',
        marginBottom: 24,
    },
    amountLabel: {
        fontSize: 12,
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    amountRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    amount: {
        fontSize: 40,
        fontWeight: '800',
        color: '#22c55e',
    },
    currency: {
        fontSize: 20,
        fontWeight: '600',
        color: '#22c55e',
    },
    cycle: {
        fontSize: 14,
        color: '#16a34a',
        marginTop: 4,
    },
    methodsContainer: {
        marginBottom: 16,
    },
    methodsTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 12,
    },
    methodCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        marginBottom: 12,
        borderWidth: 2,
        borderColor: '#e5e7eb',
    },
    methodCardPressed: {
        backgroundColor: '#f9fafb',
        borderColor: '#22c55e',
    },
    methodCardDisabled: {
        opacity: 0.6,
    },
    methodIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    methodInfo: {
        flex: 1,
    },
    methodName: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
    },
    methodDescription: {
        fontSize: 13,
        color: '#6b7280',
        marginTop: 2,
    },
    securityNote: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        marginBottom: 16,
    },
    securityText: {
        fontSize: 13,
        color: '#6b7280',
    },
    cancelButton: {
        alignItems: 'center',
        paddingVertical: 14,
    },
    cancelButtonText: {
        fontSize: 16,
        color: '#6b7280',
        fontWeight: '500',
    },
});
