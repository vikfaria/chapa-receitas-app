import { View, Text, ScrollView, Pressable, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useWallet, TRANSACTION_TYPE_CONFIG } from '@/lib/wallet';

function formatMZN(valor: number): string {
    const prefix = valor < 0 ? '-' : '';
    return prefix + Math.abs(valor).toLocaleString('pt-MZ') + ' MZN';
}

function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) return 'Hoje';
    if (dateStr === yesterday.toISOString().split('T')[0]) return 'Ontem';

    return date.toLocaleDateString('pt-MZ', { day: 'numeric', month: 'short' });
}

function TransactionModal({
    visible,
    onClose,
    type,
    onSubmit,
}: {
    visible: boolean;
    onClose: () => void;
    type: 'deposit' | 'withdrawal';
    onSubmit: (amount: number, description: string) => Promise<void>;
}) {
    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const isDeposit = type === 'deposit';
    const title = isDeposit ? 'Depósito' : 'Levantamento';
    const color = isDeposit ? '#22c55e' : '#ef4444';
    const icon = isDeposit ? 'arrow-down' : 'arrow-up';

    const handleSubmit = async () => {
        const amountNum = parseFloat(amount.replace(/[^0-9.]/g, ''));
        if (isNaN(amountNum) || amountNum <= 0) {
            Alert.alert('Erro', 'Insira um valor válido maior que 0');
            return;
        }

        setSubmitting(true);
        try {
            await onSubmit(amountNum, description);
            setAmount('');
            setDescription('');
            onClose();
        } catch (error) {
            console.error('Error submitting transaction:', error);
        } finally {
            setSubmitting(false);
        }
    };

    const handleClose = () => {
        setAmount('');
        setDescription('');
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'flex-end',
            }}>
                <View style={{
                    backgroundColor: '#ffffff',
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                    padding: 24,
                }}>
                    {/* Header */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 24 }}>
                        <View style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            backgroundColor: color + '20',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 12,
                        }}>
                            <FontAwesome name={icon as any} size={20} color={color} />
                        </View>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827', flex: 1 }}>
                            {title}
                        </Text>
                        <Pressable onPress={handleClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    {/* Amount Input */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                            Valor (MZN)
                        </Text>
                        <TextInput
                            value={amount}
                            onChangeText={setAmount}
                            keyboardType="numeric"
                            placeholder="0.00"
                            style={{
                                backgroundColor: '#f9fafb',
                                padding: 16,
                                borderRadius: 12,
                                fontSize: 24,
                                fontWeight: '600',
                                color: '#111827',
                                borderWidth: 2,
                                borderColor: amount ? color : '#e5e7eb',
                            }}
                        />
                    </View>

                    {/* Description Input */}
                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                            Descrição (opcional)
                        </Text>
                        <TextInput
                            value={description}
                            onChangeText={setDescription}
                            placeholder={isDeposit ? 'Ex: Capital inicial' : 'Ex: Despesa pessoal'}
                            style={{
                                backgroundColor: '#f9fafb',
                                padding: 12,
                                borderRadius: 12,
                                fontSize: 14,
                                color: '#111827',
                                borderWidth: 1,
                                borderColor: '#e5e7eb',
                            }}
                        />
                    </View>

                    {/* Submit Button */}
                    <Pressable
                        onPress={handleSubmit}
                        disabled={submitting || !amount}
                        style={{
                            backgroundColor: (!amount || submitting) ? '#d1d5db' : color,
                            padding: 16,
                            borderRadius: 12,
                            alignItems: 'center',
                        }}
                    >
                        {submitting ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>
                                Confirmar {title}
                            </Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

// Nota: As transações manuais (depósitos e levantamentos) são adicionadas directamente.
// As transações automáticas (entregas, acertos, manutenções, custos fixos) são criadas por triggers.

function TransactionItem({
    transaction,
    onDelete,
    checkIsIncome,
}: {
    transaction: any;
    onDelete: () => void;
    checkIsIncome: (t: any) => boolean;
}) {
    const isIncome = checkIsIncome(transaction);
    const typeConfig = TRANSACTION_TYPE_CONFIG[transaction.type] || { label: transaction.type, icon: 'question', isIncome: false };

    return (
        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 12,
        }}>
            <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: isIncome ? '#dcfce7' : '#fee2e2',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
            }}>
                <FontAwesome
                    name={typeConfig.icon as any}
                    size={16}
                    color={isIncome ? '#22c55e' : '#ef4444'}
                />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827' }}>
                    {transaction.description || typeConfig.label}
                </Text>
                <Text style={{ fontSize: 12, color: '#6b7280' }}>
                    {typeConfig.label}
                </Text>
            </View>
            <Text style={{
                fontSize: 16,
                fontWeight: '600',
                color: isIncome ? '#22c55e' : '#ef4444',
                marginRight: 8,
            }}>
                {isIncome ? '+' : '-'}{formatMZN(Math.abs(Number(transaction.amount) || 0))}
            </Text>
            <Pressable onPress={onDelete} style={{ padding: 4 }}>
                <FontAwesome name="trash-o" size={14} color="#9ca3af" />
            </Pressable>
        </View>
    );
}

export default function CarteiraScreen() {
    const router = useRouter();

    const {
        loading,
        addTransaction,
        deleteTransaction,
        getBalanceSummary,
        getGroupedTransactions,
        checkIsIncome,
    } = useWallet();

    const [showDepositModal, setShowDepositModal] = useState(false);
    const [showWithdrawalModal, setShowWithdrawalModal] = useState(false);

    const summary = getBalanceSummary();
    const groupedTransactions = getGroupedTransactions();

    const handleDeposit = async (amount: number, description: string) => {
        const { error } = await addTransaction({
            type: 'deposit',
            amount,
            description: description || 'Depósito',
        });

        if (error) {
            Alert.alert('Erro', 'Erro ao adicionar depósito');
            console.error('Deposit error:', error);
        }
    };

    const handleWithdrawal = async (amount: number, description: string) => {
        const { error } = await addTransaction({
            type: 'withdrawal',
            amount,
            description: description || 'Levantamento',
        });

        if (error) {
            Alert.alert('Erro', 'Erro ao adicionar levantamento');
            console.error('Withdrawal error:', error);
        }
    };

    const handleDelete = (id: string) => {
        Alert.alert(
            'Eliminar',
            'Tens a certeza?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: () => deleteTransaction(id),
                },
            ]
        );
    };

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
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Carteira</Text>
            </View>

            {/* Balance Card */}
            <View style={{
                backgroundColor: summary.balance >= 0 ? '#22c55e' : '#ef4444',
                margin: 16,
                borderRadius: 16,
                padding: 24,
            }}>
                <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14 }}>Saldo Total</Text>
                <Text style={{ color: '#ffffff', fontSize: 32, fontWeight: '700', marginTop: 4 }}>
                    {formatMZN(summary.balance)}
                </Text>

                <View style={{ flexDirection: 'row', marginTop: 20, gap: 16 }}>
                    <View style={{ flex: 1 }}>
                        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>Este mês</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                            <FontAwesome name="arrow-up" size={12} color="#ffffff" />
                            <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '600', marginLeft: 4 }}>
                                {formatMZN(summary.monthlyIncome)}
                            </Text>
                        </View>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>Saídas</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                            <FontAwesome name="arrow-down" size={12} color="#ffffff" />
                            <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: '600', marginLeft: 4 }}>
                                {formatMZN(summary.monthlyExpense)}
                            </Text>
                        </View>
                    </View>
                </View>
            </View>

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 12, marginHorizontal: 16, marginBottom: 16 }}>
                <Pressable
                    onPress={() => setShowDepositModal(true)}
                    style={{
                        flex: 1,
                        backgroundColor: '#22c55e',
                        padding: 16,
                        borderRadius: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                    }}
                >
                    <FontAwesome name="arrow-down" size={18} color="#ffffff" />
                    <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '600' }}>Depósito</Text>
                </Pressable>

                <Pressable
                    onPress={() => setShowWithdrawalModal(true)}
                    style={{
                        flex: 1,
                        backgroundColor: '#ef4444',
                        padding: 16,
                        borderRadius: 12,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                    }}
                >
                    <FontAwesome name="arrow-up" size={18} color="#ffffff" />
                    <Text style={{ color: '#ffffff', fontSize: 15, fontWeight: '600' }}>Levantamento</Text>
                </Pressable>
            </View>

            {/* Info Banner */}
            <View style={{
                backgroundColor: '#dbeafe',
                marginHorizontal: 16,
                marginBottom: 16,
                padding: 12,
                borderRadius: 8,
                flexDirection: 'row',
                alignItems: 'center'
            }}>
                <FontAwesome name="info-circle" size={16} color="#3b82f6" />
                <Text style={{ color: '#1e40af', fontSize: 12, marginLeft: 8, flex: 1 }}>
                    Transações automáticas de entregas/custos + depósitos/levantamentos manuais.
                </Text>
            </View>

            {/* Transactions */}
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#6b7280', marginBottom: 12 }}>
                    TRANSACÇÕES
                </Text>

                {loading ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#22c55e" />
                    </View>
                ) : groupedTransactions.length === 0 ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <FontAwesome name="credit-card" size={48} color="#d1d5db" />
                        <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                            Nenhuma transacção registada.{'\n'}
                            Cria entregas ou custos para ver aqui.
                        </Text>
                    </View>
                ) : (
                    groupedTransactions.map(group => (
                        <View key={group.date} style={{ marginBottom: 16 }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                                <Text style={{ fontSize: 13, fontWeight: '500', color: '#6b7280' }}>
                                    {formatDate(group.date)}
                                </Text>
                                <Text style={{
                                    fontSize: 13,
                                    fontWeight: '600',
                                    color: group.total >= 0 ? '#22c55e' : '#ef4444',
                                }}>
                                    {group.total >= 0 ? '+' : ''}{formatMZN(group.total)}
                                </Text>
                            </View>
                            <View style={{ backgroundColor: '#ffffff', borderRadius: 12, paddingHorizontal: 12 }}>
                                {group.transactions.map((t, i) => (
                                    <View key={t.id}>
                                        <TransactionItem
                                            transaction={t}
                                            onDelete={() => handleDelete(t.id)}
                                            checkIsIncome={checkIsIncome}
                                        />
                                        {i < group.transactions.length - 1 && (
                                            <View style={{ height: 1, backgroundColor: '#f3f4f6' }} />
                                        )}
                                    </View>
                                ))}
                            </View>
                        </View>
                    ))
                )}
            </ScrollView>

            {/* Modals */}
            <TransactionModal
                visible={showDepositModal}
                onClose={() => setShowDepositModal(false)}
                type="deposit"
                onSubmit={handleDeposit}
            />

            <TransactionModal
                visible={showWithdrawalModal}
                onClose={() => setShowWithdrawalModal(false)}
                type="withdrawal"
                onSubmit={handleWithdrawal}
            />
        </SafeAreaView>
    );
}

