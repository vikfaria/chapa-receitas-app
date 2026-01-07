import { View, Text, ScrollView, Pressable, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useDriverDebts, useSettlements } from '@/lib/debts';

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

// Modal para registar pagamento
function AddSettlementModal({
    visible,
    onClose,
    driver,
    balance,
    onSave,
}: {
    visible: boolean;
    onClose: () => void;
    driver: { id: string; name: string } | null;
    balance: number;
    onSave: (driverId: string, amount: number, notes?: string) => Promise<void>;
}) {
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!driver) return;
        const amountNum = parseFloat(amount);
        if (!amountNum || amountNum <= 0) {
            Alert.alert('Erro', 'Insere um valor válido');
            return;
        }

        setLoading(true);
        await onSave(driver.id, amountNum, notes || undefined);
        setLoading(false);
        setAmount('');
        setNotes('');
        onClose();
    };

    const handlePayAll = () => {
        setAmount(balance.toString());
    };

    if (!driver) return null;

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>Registar Pagamento</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    {/* Driver info */}
                    <View style={{ backgroundColor: '#f3f4f6', borderRadius: 12, padding: 16, marginBottom: 20 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>{driver.name}</Text>
                        <Text style={{ fontSize: 14, color: '#ef4444', marginTop: 4 }}>
                            Saldo devedor: {formatMZN(balance)}
                        </Text>
                    </View>

                    {/* Amount input */}
                    <View style={{ marginBottom: 16 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151' }}>Valor do pagamento</Text>
                            <Pressable onPress={handlePayAll}>
                                <Text style={{ fontSize: 14, color: '#22c55e' }}>Pagar tudo</Text>
                            </Pressable>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8 }}>
                            <TextInput
                                style={{ flex: 1, padding: 12, fontSize: 18, fontWeight: '600' }}
                                placeholder="0"
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                            />
                            <Text style={{ paddingRight: 12, color: '#6b7280', fontSize: 16 }}>MZN</Text>
                        </View>
                    </View>

                    {/* Notes */}
                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Notas (opcional)</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16, minHeight: 60 }}
                            placeholder="Ex: Pagamento parcial"
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                        />
                    </View>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: pressed || loading ? '#16a34a' : '#22c55e',
                            borderRadius: 12,
                            padding: 16,
                            alignItems: 'center',
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>Registar Pagamento</Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

function DebtCard({
    debt,
    onAddSettlement,
}: {
    debt: {
        driver: { id: string; name: string };
        balance: number;
        totalDelivered: number;
        totalExpected: number;
        totalSettlements: number;
        lastDeliveryDate?: string;
        lastSettlementDate?: string;
    };
    onAddSettlement: () => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const hasDebt = debt.balance > 0;
    const difference = debt.totalExpected - debt.totalDelivered;

    return (
        <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            marginBottom: 12,
            borderLeftWidth: 4,
            borderLeftColor: hasDebt ? '#ef4444' : '#22c55e',
            overflow: 'hidden',
        }}>
            {/* Header clickável */}
            <Pressable
                onPress={() => setExpanded(!expanded)}
                style={{ padding: 16 }}
            >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{
                                width: 40,
                                height: 40,
                                borderRadius: 20,
                                backgroundColor: hasDebt ? '#fee2e2' : '#dcfce7',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 12,
                            }}>
                                <Text style={{ fontSize: 16, fontWeight: '600', color: hasDebt ? '#991b1b' : '#166534' }}>
                                    {debt.driver.name.substring(0, 2).toUpperCase()}
                                </Text>
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                                    {debt.driver.name}
                                </Text>
                                <Text style={{ fontSize: 12, color: '#6b7280' }}>
                                    Toca para ver detalhes
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{
                            fontSize: 18,
                            fontWeight: '700',
                            color: hasDebt ? '#ef4444' : '#22c55e',
                        }}>
                            {hasDebt ? '-' : ''}{formatMZN(Math.abs(debt.balance))}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{ fontSize: 12, color: '#6b7280', marginRight: 4 }}>
                                {hasDebt ? 'Deve' : 'OK'}
                            </Text>
                            <FontAwesome
                                name={expanded ? 'chevron-up' : 'chevron-down'}
                                size={12}
                                color="#9ca3af"
                            />
                        </View>
                    </View>
                </View>
            </Pressable>

            {/* Detalhes expandidos */}
            {expanded && (
                <View style={{
                    paddingHorizontal: 16,
                    paddingBottom: 16,
                    borderTopWidth: 1,
                    borderTopColor: '#f3f4f6',
                }}>
                    {/* Resumo de valores */}
                    <View style={{
                        backgroundColor: '#f9fafb',
                        borderRadius: 8,
                        padding: 12,
                        marginTop: 12,
                        marginBottom: 12,
                    }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                            📊 Resumo Total
                        </Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                            <Text style={{ fontSize: 13, color: '#6b7280' }}>Esperado (total):</Text>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: '#111827' }}>{formatMZN(debt.totalExpected)}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                            <Text style={{ fontSize: 13, color: '#6b7280' }}>Entregue (total):</Text>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: '#22c55e' }}>{formatMZN(debt.totalDelivered)}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                            <Text style={{ fontSize: 13, color: '#6b7280' }}>Diferença:</Text>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: difference > 0 ? '#ef4444' : '#22c55e' }}>
                                {difference > 0 ? '-' : '+'}{formatMZN(Math.abs(difference))}
                            </Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ fontSize: 13, color: '#6b7280' }}>Acertos pagos:</Text>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: '#22c55e' }}>{formatMZN(debt.totalSettlements)}</Text>
                        </View>
                    </View>

                    {/* Datas */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                        {debt.lastDeliveryDate && (
                            <View>
                                <Text style={{ fontSize: 11, color: '#9ca3af' }}>Última entrega</Text>
                                <Text style={{ fontSize: 12, color: '#374151' }}>
                                    {new Date(debt.lastDeliveryDate).toLocaleDateString('pt-MZ')}
                                </Text>
                            </View>
                        )}
                        {debt.lastSettlementDate && (
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={{ fontSize: 11, color: '#9ca3af' }}>Último acerto</Text>
                                <Text style={{ fontSize: 12, color: '#374151' }}>
                                    {new Date(debt.lastSettlementDate).toLocaleDateString('pt-MZ')}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Botão de pagamento */}
                    {hasDebt && (
                        <Pressable
                            onPress={onAddSettlement}
                            style={({ pressed }) => ({
                                backgroundColor: pressed ? '#16a34a' : '#22c55e',
                                borderRadius: 8,
                                padding: 12,
                                alignItems: 'center',
                                flexDirection: 'row',
                                justifyContent: 'center',
                            })}
                        >
                            <FontAwesome name="money" size={16} color="#ffffff" style={{ marginRight: 8 }} />
                            <Text style={{ color: '#ffffff', fontWeight: '600' }}>Registar Pagamento</Text>
                        </Pressable>
                    )}
                </View>
            )}
        </View>
    );
}

export default function DividasScreen() {
    const router = useRouter();
    const { debts, loading, fetchDebts, totals } = useDriverDebts();
    const { addSettlement } = useSettlements();
    const [selectedDriver, setSelectedDriver] = useState<{ id: string; name: string; balance: number } | null>(null);
    const [showModal, setShowModal] = useState(false);

    const handleOpenSettlement = (driver: { id: string; name: string }, balance: number) => {
        setSelectedDriver({ ...driver, balance });
        setShowModal(true);
    };

    const handleAddSettlement = async (driverId: string, amount: number, notes?: string) => {
        const today = new Date().toISOString().split('T')[0];
        const { error } = await addSettlement({
            driver_id: driverId,
            amount_paid: amount,
            date: today,  // Corrigido: 'date' em vez de 'settlement_date'
            notes,
        });

        if (error) {
            Alert.alert('Erro', 'Não foi possível registar o pagamento');
        } else {
            fetchDebts(); // Actualizar lista
        }
    };

    const driversWithDebt = debts.filter(d => d.balance > 0);
    const driversOk = debts.filter(d => d.balance <= 0);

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
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Dívidas</Text>
            </View>

            {/* Summary */}
            <View style={{
                backgroundColor: totals.totalDebt > 0 ? '#fef2f2' : '#f0fdf4',
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View>
                        <Text style={{ fontSize: 14, color: '#6b7280' }}>Total em dívidas</Text>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: totals.totalDebt > 0 ? '#ef4444' : '#22c55e' }}>
                            {formatMZN(totals.totalDebt)}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 14, color: '#6b7280' }}>Motoristas</Text>
                        <Text style={{ fontSize: 20, fontWeight: '600', color: '#111827' }}>
                            {totals.driversWithDebt} com dívida
                        </Text>
                    </View>
                </View>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {loading ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#22c55e" />
                    </View>
                ) : debts.length === 0 ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <FontAwesome name="users" size={48} color="#d1d5db" />
                        <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                            Nenhum motorista registado.{'\n'}
                            Adiciona motoristas na aba Viaturas.
                        </Text>
                    </View>
                ) : (
                    <>
                        {/* Motoristas com dívida */}
                        {driversWithDebt.length > 0 && (
                            <>
                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#ef4444', marginBottom: 12 }}>
                                    COM DÍVIDA ({driversWithDebt.length})
                                </Text>
                                {driversWithDebt.map(debt => (
                                    <DebtCard
                                        key={debt.driver.id}
                                        debt={debt}
                                        onAddSettlement={() => handleOpenSettlement(debt.driver, debt.balance)}
                                    />
                                ))}
                            </>
                        )}

                        {/* Motoristas OK */}
                        {driversOk.length > 0 && (
                            <>
                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#22c55e', marginTop: 20, marginBottom: 12 }}>
                                    EM DIA ({driversOk.length})
                                </Text>
                                {driversOk.map(debt => (
                                    <DebtCard
                                        key={debt.driver.id}
                                        debt={debt}
                                        onAddSettlement={() => { }}
                                    />
                                ))}
                            </>
                        )}
                    </>
                )}
            </ScrollView>

            {/* Modal */}
            <AddSettlementModal
                visible={showModal}
                onClose={() => setShowModal(false)}
                driver={selectedDriver}
                balance={selectedDriver?.balance || 0}
                onSave={handleAddSettlement}
            />
        </SafeAreaView>
    );
}
