import { View, Text, ScrollView, ActivityIndicator, Pressable, TextInput, Modal, Alert, Dimensions } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useAdminPayments, useAdminOrganizations, Payment } from '@/lib/admin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_MOBILE = SCREEN_WIDTH < 768;

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

const PAYMENT_METHODS = [
    { id: 'mpesa', label: 'M-Pesa', icon: 'mobile', color: '#ef4444' },
    { id: 'bank_transfer', label: 'Banco', icon: 'bank', color: '#3b82f6' },
    { id: 'card', label: 'Cartão', icon: 'credit-card', color: '#8b5cf6' },
];

function NewPaymentModal({
    visible,
    onClose,
    onSave,
    organizations,
}: {
    visible: boolean;
    onClose: () => void;
    onSave: (data: any) => Promise<{ error: any }>;
    organizations: { id: string; name: string }[];
}) {
    const [orgId, setOrgId] = useState('');
    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState<'mpesa' | 'bank_transfer' | 'card'>('mpesa');
    const [reference, setReference] = useState('');
    const [phone, setPhone] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!orgId) {
            Alert.alert('Erro', 'Selecciona uma organização');
            return;
        }
        if (!amount || parseFloat(amount) <= 0) {
            Alert.alert('Erro', 'Insere um valor válido');
            return;
        }
        setLoading(true);
        const { error } = await onSave({
            organization_id: orgId,
            amount: parseFloat(amount),
            payment_method: method,
            payment_reference: reference,
            phone_number: phone,
            notes,
        });
        setLoading(false);

        if (error) {
            Alert.alert('Erro', 'Não foi possível registar: ' + error.message);
        } else {
            Alert.alert('Sucesso', 'Pagamento registado!');
            setOrgId('');
            setAmount('');
            setReference('');
            setPhone('');
            setNotes('');
            onClose();
        }
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'flex-end' }}>
                <View style={{
                    backgroundColor: '#1e293b',
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                    padding: 20,
                    maxHeight: '90%',
                }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: '#ffffff' }}>
                            Registar Pagamento
                        </Text>
                        <Pressable onPress={onClose} style={{ padding: 8 }}>
                            <FontAwesome name="times" size={20} color="#94a3b8" />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={{ gap: 14 }}>
                            {/* Organization */}
                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 8, fontSize: 13 }}>Organização *</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                    {organizations.map((org) => (
                                        <Pressable
                                            key={org.id}
                                            onPress={() => setOrgId(org.id)}
                                            style={{
                                                paddingHorizontal: 14,
                                                paddingVertical: 10,
                                                borderRadius: 10,
                                                marginRight: 8,
                                                backgroundColor: orgId === org.id ? '#3b82f6' : '#0f172a',
                                                borderWidth: 1,
                                                borderColor: orgId === org.id ? '#3b82f6' : '#334155',
                                            }}
                                        >
                                            <Text style={{ color: '#ffffff', fontSize: 13 }}>{org.name}</Text>
                                        </Pressable>
                                    ))}
                                </ScrollView>
                            </View>

                            {/* Amount */}
                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Valor (MZN) *</Text>
                                <TextInput
                                    style={{
                                        backgroundColor: '#0f172a',
                                        borderRadius: 10,
                                        padding: 16,
                                        color: '#ffffff',
                                        borderWidth: 1,
                                        borderColor: '#334155',
                                        fontSize: 20,
                                        fontWeight: '600',
                                    }}
                                    value={amount}
                                    onChangeText={setAmount}
                                    keyboardType="numeric"
                                    placeholder="0"
                                    placeholderTextColor="#64748b"
                                />
                            </View>

                            {/* Payment Method */}
                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 8, fontSize: 13 }}>Método</Text>
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    {PAYMENT_METHODS.map((m) => (
                                        <Pressable
                                            key={m.id}
                                            onPress={() => setMethod(m.id as any)}
                                            style={{
                                                flex: 1,
                                                padding: 14,
                                                borderRadius: 12,
                                                backgroundColor: method === m.id ? `${m.color}20` : '#0f172a',
                                                borderWidth: 2,
                                                borderColor: method === m.id ? m.color : '#334155',
                                                alignItems: 'center',
                                            }}
                                        >
                                            <FontAwesome name={m.icon as any} size={22} color={method === m.id ? m.color : '#64748b'} />
                                            <Text style={{
                                                color: method === m.id ? m.color : '#94a3b8',
                                                fontSize: 11,
                                                marginTop: 6,
                                                fontWeight: '500',
                                            }}>
                                                {m.label}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </View>

                            {/* Reference */}
                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Referência</Text>
                                <TextInput
                                    style={{
                                        backgroundColor: '#0f172a',
                                        borderRadius: 10,
                                        padding: 14,
                                        color: '#ffffff',
                                        borderWidth: 1,
                                        borderColor: '#334155',
                                    }}
                                    value={reference}
                                    onChangeText={setReference}
                                    placeholder="ID da transação"
                                    placeholderTextColor="#64748b"
                                />
                            </View>

                            {/* Phone for M-Pesa */}
                            {method === 'mpesa' && (
                                <View>
                                    <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Telefone M-Pesa</Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: '#0f172a',
                                            borderRadius: 10,
                                            padding: 14,
                                            color: '#ffffff',
                                            borderWidth: 1,
                                            borderColor: '#334155',
                                        }}
                                        value={phone}
                                        onChangeText={setPhone}
                                        keyboardType="phone-pad"
                                        placeholder="+258 84 xxx xxxx"
                                        placeholderTextColor="#64748b"
                                    />
                                </View>
                            )}

                            {/* Notes */}
                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Notas</Text>
                                <TextInput
                                    style={{
                                        backgroundColor: '#0f172a',
                                        borderRadius: 10,
                                        padding: 14,
                                        color: '#ffffff',
                                        borderWidth: 1,
                                        borderColor: '#334155',
                                        minHeight: 60,
                                    }}
                                    value={notes}
                                    onChangeText={setNotes}
                                    multiline
                                    placeholder="Observações..."
                                    placeholderTextColor="#64748b"
                                />
                            </View>
                        </View>
                    </ScrollView>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading}
                        style={({ pressed }) => ({
                            marginTop: 20,
                            padding: 16,
                            borderRadius: 12,
                            backgroundColor: pressed ? '#16a34a' : '#22c55e',
                            alignItems: 'center',
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" size="small" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 15 }}>
                                Registar Pagamento
                            </Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

function PaymentCard({ payment }: { payment: Payment }) {
    const methodInfo = PAYMENT_METHODS.find(m => m.id === payment.payment_method);

    return (
        <View style={{
            backgroundColor: '#1e293b',
            borderRadius: 12,
            padding: 14,
            marginBottom: 10,
            borderWidth: 1,
            borderColor: '#334155',
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: `${methodInfo?.color || '#64748b'}20`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                }}>
                    <FontAwesome name={(methodInfo?.icon || 'money') as any} size={18} color={methodInfo?.color || '#64748b'} />
                </View>

                <View style={{ flex: 1 }}>
                    <Text style={{ color: '#ffffff', fontWeight: '500', fontSize: 14 }} numberOfLines={1}>
                        {payment.organization?.name || 'N/A'}
                    </Text>
                    <Text style={{ color: '#64748b', fontSize: 11, marginTop: 2 }}>
                        {methodInfo?.label} • {new Date(payment.created_at).toLocaleDateString('pt-PT')}
                    </Text>
                    {payment.payment_reference && (
                        <Text style={{ color: '#64748b', fontSize: 10, marginTop: 2 }}>
                            Ref: {payment.payment_reference}
                        </Text>
                    )}
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: '#22c55e', fontSize: 16, fontWeight: '700' }}>
                        {formatMZN(payment.amount)}
                    </Text>
                    <View style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 10,
                        backgroundColor: payment.status === 'completed' ? '#22c55e20' : '#f59e0b20',
                        marginTop: 4,
                    }}>
                        <Text style={{
                            fontSize: 10,
                            fontWeight: '500',
                            color: payment.status === 'completed' ? '#22c55e' : '#f59e0b',
                        }}>
                            {payment.status === 'completed' ? 'Pago' : 'Pendente'}
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

export default function PaymentsScreen() {
    const { payments, loading, recordPayment, fetchPayments } = useAdminPayments();
    const { organizations } = useAdminOrganizations();
    const [showModal, setShowModal] = useState(false);
    const [filter, setFilter] = useState<'all' | 'completed' | 'pending'>('all');

    const filteredPayments = payments.filter(p =>
        filter === 'all' || p.status === filter
    );

    // Stats
    const totalCompleted = payments.filter(p => p.status === 'completed').reduce((acc, p) => acc + p.amount, 0);
    const totalPending = payments.filter(p => p.status === 'pending').reduce((acc, p) => acc + p.amount, 0);
    const thisMonth = payments.filter(p => {
        const d = new Date(p.created_at);
        const now = new Date();
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && p.status === 'completed';
    }).reduce((acc, p) => acc + p.amount, 0);

    if (loading) {
        return (
            <View style={{ flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#3b82f6" />
            </View>
        );
    }

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: '#0f172a' }}
            contentContainerStyle={{ padding: 16 }}
        >
            {/* Header */}
            {!IS_MOBILE && (
                <View style={{ marginBottom: 24 }}>
                    <Text style={{ fontSize: 28, fontWeight: '700', color: '#ffffff' }}>
                        Pagamentos
                    </Text>
                    <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>
                        {payments.length} pagamentos registados
                    </Text>
                </View>
            )}

            {/* Stats */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                <View style={{
                    flex: 1,
                    backgroundColor: '#1e293b',
                    borderRadius: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: '#334155',
                    alignItems: 'center',
                }}>
                    <Text style={{ color: '#22c55e', fontSize: 18, fontWeight: '700' }}>
                        {formatMZN(thisMonth)}
                    </Text>
                    <Text style={{ color: '#64748b', fontSize: 10, marginTop: 2 }}>Este mês</Text>
                </View>
                <View style={{
                    flex: 1,
                    backgroundColor: '#1e293b',
                    borderRadius: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: '#334155',
                    alignItems: 'center',
                }}>
                    <Text style={{ color: '#f59e0b', fontSize: 18, fontWeight: '700' }}>
                        {formatMZN(totalPending)}
                    </Text>
                    <Text style={{ color: '#64748b', fontSize: 10, marginTop: 2 }}>Pendente</Text>
                </View>
            </View>

            {/* Add Payment Button */}
            <Pressable
                onPress={() => setShowModal(true)}
                style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: pressed ? '#16a34a' : '#22c55e',
                    paddingVertical: 14,
                    borderRadius: 12,
                    marginBottom: 16,
                })}
            >
                <FontAwesome name="plus" size={14} color="#ffffff" />
                <Text style={{ color: '#ffffff', fontWeight: '600', marginLeft: 8 }}>Registar Pagamento</Text>
            </Pressable>

            {/* Filter */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                {(['all', 'completed', 'pending'] as const).map((f) => (
                    <Pressable
                        key={f}
                        onPress={() => setFilter(f)}
                        style={{
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            borderRadius: 20,
                            backgroundColor: filter === f ? '#3b82f6' : '#1e293b',
                            borderWidth: 1,
                            borderColor: filter === f ? '#3b82f6' : '#334155',
                        }}
                    >
                        <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '500' }}>
                            {f === 'all' ? 'Todos' : f === 'completed' ? 'Pagos' : 'Pendentes'}
                        </Text>
                    </Pressable>
                ))}
            </View>

            {/* Payments List */}
            {filteredPayments.length === 0 ? (
                <View style={{
                    backgroundColor: '#1e293b',
                    borderRadius: 16,
                    padding: 40,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#334155',
                }}>
                    <FontAwesome name="credit-card" size={40} color="#334155" />
                    <Text style={{ color: '#64748b', marginTop: 12 }}>
                        Nenhum pagamento encontrado
                    </Text>
                </View>
            ) : (
                filteredPayments.map((payment) => (
                    <PaymentCard key={payment.id} payment={payment} />
                ))
            )}

            {/* Refresh */}
            <Pressable
                onPress={() => fetchPayments()}
                style={({ pressed }) => ({
                    marginTop: 8,
                    padding: 14,
                    borderRadius: 12,
                    backgroundColor: pressed ? '#334155' : '#1e293b',
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: '#334155',
                })}
            >
                <FontAwesome name="refresh" size={14} color="#94a3b8" />
                <Text style={{ color: '#94a3b8', marginLeft: 8 }}>Actualizar</Text>
            </Pressable>

            <NewPaymentModal
                visible={showModal}
                onClose={() => setShowModal(false)}
                onSave={recordPayment}
                organizations={organizations.map(o => ({ id: o.id, name: o.name }))}
            />
        </ScrollView>
    );
}
