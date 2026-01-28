import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    Pressable,
    Modal,
    StyleSheet,
    Linking,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { ENTERPRISE_CONTACT, ENTERPRISE_PRICE_PER_VEHICLE } from '@/lib/subscription';

interface ContactModalProps {
    visible: boolean;
    onClose: () => void;
}

export default function ContactModal({ visible, onClose }: ContactModalProps) {
    const [name, setName] = useState('');
    const [company, setCompany] = useState('');
    const [vehicleCount, setVehicleCount] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');

    const estimatedPrice = () => {
        const count = parseInt(vehicleCount) || 0;
        if (count < 11) return null;
        const min = count * ENTERPRISE_PRICE_PER_VEHICLE.min;
        const max = count * ENTERPRISE_PRICE_PER_VEHICLE.max;
        return { min, max };
    };

    const handleWhatsApp = () => {
        if (!name.trim() || !vehicleCount.trim()) {
            Alert.alert('Campos obrigatórios', 'Por favor preencha o nome e número de viaturas.');
            return;
        }

        const message = encodeURIComponent(
            `Olá! Sou ${name}${company ? ` da ${company}` : ''}.

Tenho interesse no Plano Empresa do Chapa & Receitas.

📊 Número de viaturas: ${vehicleCount}
📞 Contacto: ${phone || 'Não informado'}
📧 Email: ${email || 'Não informado'}

Gostaria de saber mais sobre os preços e condições.`
        );

        Linking.openURL(`https://wa.me/${ENTERPRISE_CONTACT.whatsapp.replace('+', '')}?text=${message}`);
        onClose();
    };

    const handleEmail = () => {
        if (!name.trim() || !vehicleCount.trim()) {
            Alert.alert('Campos obrigatórios', 'Por favor preencha o nome e número de viaturas.');
            return;
        }

        const subject = encodeURIComponent('Interesse no Plano Empresa - Chapa & Receitas');
        const body = encodeURIComponent(
            `Olá,

Sou ${name}${company ? ` da ${company}` : ''}.

Tenho interesse no Plano Empresa do Chapa & Receitas.

Número de viaturas: ${vehicleCount}
Contacto: ${phone || 'Não informado'}
Email: ${email || 'Não informado'}

Gostaria de saber mais sobre os preços e condições.

Obrigado!`
        );

        Linking.openURL(`mailto:${ENTERPRISE_CONTACT.email}?subject=${subject}&body=${body}`);
        onClose();
    };

    const price = estimatedPrice();

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    style={styles.keyboardView}
                >
                    <View style={styles.container}>
                        <ScrollView showsVerticalScrollIndicator={false}>
                            {/* Header */}
                            <View style={styles.header}>
                                <Text style={styles.title}>Plano Empresa</Text>
                                <Pressable onPress={onClose} style={styles.closeButton}>
                                    <FontAwesome name="times" size={20} color="#6b7280" />
                                </Pressable>
                            </View>

                            <Text style={styles.subtitle}>
                                Para frotas com 11+ viaturas. Preencha os dados e entraremos em contacto.
                            </Text>

                            {/* Form */}
                            <View style={styles.form}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Seu nome *</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Nome completo"
                                        value={name}
                                        onChangeText={setName}
                                    />
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Empresa (opcional)</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Nome da empresa"
                                        value={company}
                                        onChangeText={setCompany}
                                    />
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Quantas viaturas? *</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Ex: 15"
                                        keyboardType="number-pad"
                                        value={vehicleCount}
                                        onChangeText={setVehicleCount}
                                    />
                                </View>

                                {price && (
                                    <View style={styles.priceEstimate}>
                                        <FontAwesome name="calculator" size={16} color="#22c55e" />
                                        <Text style={styles.priceText}>
                                            Estimativa: {price.min.toLocaleString()} - {price.max.toLocaleString()} MZN/mês
                                        </Text>
                                    </View>
                                )}

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Telefone</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="+258 84 xxx xxxx"
                                        keyboardType="phone-pad"
                                        value={phone}
                                        onChangeText={setPhone}
                                    />
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Email</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="seu@email.com"
                                        keyboardType="email-address"
                                        autoCapitalize="none"
                                        value={email}
                                        onChangeText={setEmail}
                                    />
                                </View>
                            </View>

                            {/* Actions */}
                            <View style={styles.actions}>
                                <Pressable
                                    style={[styles.button, styles.whatsappButton]}
                                    onPress={handleWhatsApp}
                                >
                                    <FontAwesome name="whatsapp" size={20} color="#fff" />
                                    <Text style={styles.buttonText}>Enviar via WhatsApp</Text>
                                </Pressable>

                                <Pressable
                                    style={[styles.button, styles.emailButton]}
                                    onPress={handleEmail}
                                >
                                    <FontAwesome name="envelope" size={18} color="#fff" />
                                    <Text style={styles.buttonText}>Enviar por Email</Text>
                                </Pressable>
                            </View>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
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
    keyboardView: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    container: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '90%',
        padding: 24,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#111827',
    },
    closeButton: {
        padding: 8,
    },
    subtitle: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 24,
    },
    form: {
        gap: 16,
    },
    inputGroup: {
        gap: 6,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#374151',
    },
    input: {
        borderWidth: 1,
        borderColor: '#e5e7eb',
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        backgroundColor: '#f9fafb',
    },
    priceEstimate: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#ecfdf5',
        padding: 12,
        borderRadius: 8,
    },
    priceText: {
        fontSize: 14,
        color: '#059669',
        fontWeight: '500',
    },
    actions: {
        marginTop: 24,
        gap: 12,
    },
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: 16,
        borderRadius: 12,
    },
    whatsappButton: {
        backgroundColor: '#25D366',
    },
    emailButton: {
        backgroundColor: '#3b82f6',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
