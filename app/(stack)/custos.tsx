import { View, Text, ScrollView, Pressable, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useFixedCosts, COST_TYPES } from '@/lib/costs';
import { useVehicles } from '@/lib/hooks';

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

// Modal para adicionar custo
function AddCostModal({
    visible,
    onClose,
    vehicles,
    onSave,
}: {
    visible: boolean;
    onClose: () => void;
    vehicles: { id: string; plate: string }[];
    onSave: (data: any) => Promise<void>;
}) {
    const [costType, setCostType] = useState('');
    const [amount, setAmount] = useState('');
    const [notes, setNotes] = useState('');
    const [vehicleId, setVehicleId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!costType || !amount) {
            Alert.alert('Erro', 'Selecciona o tipo e insere o valor');
            return;
        }

        setLoading(true);
        await onSave({
            cost_type: costType,
            amount: parseFloat(amount),
            vehicle_id: vehicleId || undefined,
            notes: notes || undefined,
        });
        setLoading(false);
        setCostType('');
        setAmount('');
        setNotes('');
        setVehicleId(null);
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '90%' }}>
                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>Novo Custo Fixo</Text>
                            <Pressable onPress={onClose}>
                                <FontAwesome name="times" size={24} color="#6b7280" />
                            </Pressable>
                        </View>

                        {/* Tipo de Custo */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Tipo *</Text>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                                {COST_TYPES.map(cat => (
                                    <Pressable
                                        key={cat.id}
                                        onPress={() => setCostType(cat.id)}
                                        style={{
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            backgroundColor: costType === cat.id ? '#22c55e' : '#f3f4f6',
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <FontAwesome name={cat.icon as any} size={14} color={costType === cat.id ? '#ffffff' : '#6b7280'} />
                                        <Text style={{ marginLeft: 8, color: costType === cat.id ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                            {cat.label}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </View>

                        {/* Valor */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Valor *</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8 }}>
                                <TextInput
                                    style={{ flex: 1, padding: 12, fontSize: 16 }}
                                    placeholder="0"
                                    value={amount}
                                    onChangeText={setAmount}
                                    keyboardType="numeric"
                                />
                                <Text style={{ paddingRight: 12, color: '#6b7280' }}>MZN</Text>
                            </View>
                        </View>

                        {/* Notas */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Descrição (opcional)</Text>
                            <TextInput
                                style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                                placeholder="Ex: Seguro anual 2024"
                                value={notes}
                                onChangeText={setNotes}
                            />
                        </View>

                        {/* Viatura (opcional) */}
                        <View style={{ marginBottom: 24 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Viatura (opcional)</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    <Pressable
                                        onPress={() => setVehicleId(null)}
                                        style={{
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            backgroundColor: vehicleId === null ? '#6b7280' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ color: vehicleId === null ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                            Geral
                                        </Text>
                                    </Pressable>
                                    {vehicles.map(v => (
                                        <Pressable
                                            key={v.id}
                                            onPress={() => setVehicleId(v.id)}
                                            style={{
                                                paddingHorizontal: 16,
                                                paddingVertical: 10,
                                                borderRadius: 8,
                                                backgroundColor: vehicleId === v.id ? '#22c55e' : '#f3f4f6',
                                            }}
                                        >
                                            <Text style={{ color: vehicleId === v.id ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                                {v.plate}
                                            </Text>
                                        </Pressable>
                                    ))}
                                </View>
                            </ScrollView>
                        </View>

                        <Pressable
                            onPress={handleSave}
                            disabled={loading || !costType || !amount}
                            style={({ pressed }) => ({
                                backgroundColor: (pressed || loading || !costType || !amount) ? '#9ca3af' : '#22c55e',
                                borderRadius: 12,
                                padding: 16,
                                alignItems: 'center',
                            })}
                        >
                            {loading ? (
                                <ActivityIndicator color="#ffffff" />
                            ) : (
                                <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>Guardar</Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

function CostCard({
    cost,
    onDelete,
}: {
    cost: any;
    onDelete: () => void;
}) {
    const costTypeInfo = COST_TYPES.find(c => c.id === cost.cost_type) || COST_TYPES[5];

    // Format date for display
    const formatDate = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    return (
        <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
        }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: '#f3f4f6',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                    }}>
                        <FontAwesome name={costTypeInfo.icon as any} size={18} color="#6b7280" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                            {costTypeInfo.label}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                            {cost.notes && (
                                <Text style={{ fontSize: 12, color: '#6b7280' }}>{cost.notes}</Text>
                            )}
                            {cost.vehicle && (
                                <Text style={{ fontSize: 12, color: '#6b7280', marginLeft: cost.notes ? 8 : 0 }}>
                                    {cost.notes ? '• ' : ''}{cost.vehicle.plate}
                                </Text>
                            )}
                        </View>
                    </View>
                </View>

                <Pressable onPress={onDelete} style={{ padding: 8 }}>
                    <FontAwesome name="trash-o" size={16} color="#ef4444" />
                </Pressable>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6' }}>
                <View>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#ef4444' }}>
                        {formatMZN(cost.amount)}
                    </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 12, color: '#6b7280' }}>Data</Text>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151' }}>
                        {formatDate(cost.date)}
                    </Text>
                </View>
            </View>
        </View>
    );
}

export default function CustosScreen() {
    const router = useRouter();
    const [showAdd, setShowAdd] = useState(false);

    const { vehicles } = useVehicles();
    const { costs, loading, addCost, deleteCost, getTotals } = useFixedCosts();

    const totals = getTotals();

    const handleAddCost = async (data: any) => {
        const { error } = await addCost(data);
        if (error) {
            Alert.alert('Erro', 'Não foi possível guardar');
        }
    };

    const handleDelete = (id: string, name: string) => {
        Alert.alert(
            'Eliminar custo',
            `Tens a certeza que queres eliminar "${name}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteCost(id);
                        if (error) Alert.alert('Erro', 'Não foi possível eliminar');
                    }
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
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Custos Fixos</Text>
            </View>

            {/* Summary */}
            <View style={{
                backgroundColor: '#ffffff',
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View>
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>Total de Custos</Text>
                        <Text style={{ fontSize: 24, fontWeight: '700', color: '#ef4444' }}>
                            {formatMZN(totals.total || 0)}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>Registos</Text>
                        <Text style={{ fontSize: 20, fontWeight: '600', color: '#374151' }}>
                            {totals.count || 0}
                        </Text>
                    </View>
                </View>

                {/* By cost type */}
                {totals.byCostType && totals.byCostType.length > 0 && (
                    <View style={{ marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {totals.byCostType.map(cat => (
                            <View key={cat.id} style={{
                                backgroundColor: '#f3f4f6',
                                paddingHorizontal: 12,
                                paddingVertical: 6,
                                borderRadius: 16,
                                flexDirection: 'row',
                                alignItems: 'center',
                            }}>
                                <FontAwesome name={cat.icon as any} size={12} color="#6b7280" />
                                <Text style={{ fontSize: 12, color: '#374151', marginLeft: 6 }}>
                                    {formatMZN(cat.total)}
                                </Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <Text style={{ fontSize: 14, color: '#6b7280' }}>
                        {totals.count} custo{totals.count !== 1 ? 's' : ''} activo{totals.count !== 1 ? 's' : ''}
                    </Text>
                    <Pressable
                        onPress={() => setShowAdd(true)}
                        style={{
                            backgroundColor: '#22c55e',
                            paddingHorizontal: 16,
                            paddingVertical: 8,
                            borderRadius: 8,
                            flexDirection: 'row',
                            alignItems: 'center',
                        }}
                    >
                        <FontAwesome name="plus" size={14} color="#ffffff" />
                        <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Adicionar</Text>
                    </Pressable>
                </View>

                {loading ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#22c55e" />
                    </View>
                ) : costs.length === 0 ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <FontAwesome name="money" size={48} color="#d1d5db" />
                        <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                            Nenhum custo fixo registado.{'\n'}
                            Adiciona seguros, licenças, etc.
                        </Text>
                    </View>
                ) : (
                    costs.map(cost => (
                        <CostCard
                            key={cost.id}
                            cost={cost}
                            onDelete={() => handleDelete(cost.id, cost.cost_type || 'Custo')}
                        />
                    ))
                )}
            </ScrollView>

            {/* Modal */}
            <AddCostModal
                visible={showAdd}
                onClose={() => setShowAdd(false)}
                vehicles={vehicles}
                onSave={handleAddCost}
            />
        </SafeAreaView>
    );
}
