import React from 'react';
import {
    View,
    Text,
    Modal,
    Pressable,
    StyleSheet,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';

interface UpgradePromptModalProps {
    visible: boolean;
    onClose: () => void;
    message: string;
    currentCount: number;
    limit: number;
    resourceType: 'vehicle' | 'driver' | 'user';
}

const RESOURCE_LABELS = {
    vehicle: { singular: 'viatura', plural: 'viaturas', icon: 'car' },
    driver: { singular: 'motorista', plural: 'motoristas', icon: 'user' },
    user: { singular: 'utilizador', plural: 'utilizadores', icon: 'users' },
};

export default function UpgradePromptModal({
    visible,
    onClose,
    message,
    currentCount,
    limit,
    resourceType,
}: UpgradePromptModalProps) {
    const router = useRouter();
    const labels = RESOURCE_LABELS[resourceType];

    const handleUpgrade = () => {
        onClose();
        router.push('/(stack)/facturacao');
    };

    return (
        <Modal
            visible={visible}
            animationType="fade"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.container}>
                    {/* Icon */}
                    <View style={styles.iconContainer}>
                        <FontAwesome name="lock" size={32} color="#f59e0b" />
                    </View>

                    {/* Title */}
                    <Text style={styles.title}>Limite Atingido</Text>

                    {/* Message */}
                    <Text style={styles.message}>{message}</Text>

                    {/* Usage indicator */}
                    <View style={styles.usageContainer}>
                        <FontAwesome name={labels.icon as any} size={20} color="#6b7280" />
                        <Text style={styles.usageText}>
                            {currentCount} / {limit} {labels.plural}
                        </Text>
                    </View>

                    {/* Progress bar */}
                    <View style={styles.progressBar}>
                        <View
                            style={[
                                styles.progressFill,
                                { width: '100%', backgroundColor: '#ef4444' }
                            ]}
                        />
                    </View>

                    {/* Upgrade Benefits */}
                    <View style={styles.benefitsContainer}>
                        <Text style={styles.benefitsTitle}>Com o upgrade pode:</Text>
                        <View style={styles.benefitItem}>
                            <FontAwesome name="check-circle" size={16} color="#22c55e" />
                            <Text style={styles.benefitText}>Adicionar mais {labels.plural}</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <FontAwesome name="check-circle" size={16} color="#22c55e" />
                            <Text style={styles.benefitText}>Aceder a funcionalidades avançadas</Text>
                        </View>
                        <View style={styles.benefitItem}>
                            <FontAwesome name="check-circle" size={16} color="#22c55e" />
                            <Text style={styles.benefitText}>Relatórios e análises detalhadas</Text>
                        </View>
                    </View>

                    {/* Buttons */}
                    <View style={styles.buttonContainer}>
                        <Pressable style={styles.upgradeButton} onPress={handleUpgrade}>
                            <FontAwesome name="arrow-up" size={16} color="#fff" />
                            <Text style={styles.upgradeButtonText}>Ver Planos</Text>
                        </Pressable>
                        <Pressable style={styles.cancelButton} onPress={onClose}>
                            <Text style={styles.cancelButtonText}>Agora não</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    container: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 28,
        width: '100%',
        maxWidth: 360,
        alignItems: 'center',
    },
    iconContainer: {
        width: 72,
        height: 72,
        backgroundColor: '#fef3c7',
        borderRadius: 36,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 8,
    },
    message: {
        fontSize: 15,
        color: '#6b7280',
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 22,
    },
    usageContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    usageText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#374151',
    },
    progressBar: {
        width: '100%',
        height: 8,
        backgroundColor: '#f3f4f6',
        borderRadius: 4,
        marginBottom: 20,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        borderRadius: 4,
    },
    benefitsContainer: {
        width: '100%',
        backgroundColor: '#f9fafb',
        borderRadius: 12,
        padding: 16,
        marginBottom: 20,
    },
    benefitsTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 12,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 8,
    },
    benefitText: {
        fontSize: 14,
        color: '#4b5563',
    },
    buttonContainer: {
        width: '100%',
        gap: 12,
    },
    upgradeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#22c55e',
        paddingVertical: 16,
        borderRadius: 12,
    },
    upgradeButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    cancelButton: {
        alignItems: 'center',
        paddingVertical: 12,
    },
    cancelButtonText: {
        fontSize: 14,
        color: '#9ca3af',
    },
});
