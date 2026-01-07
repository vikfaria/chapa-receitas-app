import { View, Text, ScrollView, ActivityIndicator, Pressable, TextInput, Modal, Alert, Dimensions } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useEffect } from 'react';
import { useAdminPlans, SubscriptionPlan } from '@/lib/admin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_MOBILE = SCREEN_WIDTH < 768;

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

function PlanModal({
    visible,
    plan,
    onClose,
    onSave,
}: {
    visible: boolean;
    plan?: SubscriptionPlan;
    onClose: () => void;
    onSave: (data: Partial<SubscriptionPlan>) => Promise<void>;
}) {
    const [name, setName] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [priceMonthly, setPriceMonthly] = useState('0');
    const [priceYearly, setPriceYearly] = useState('0');
    const [maxVehicles, setMaxVehicles] = useState('5');
    const [maxDrivers, setMaxDrivers] = useState('5');
    const [maxUsers, setMaxUsers] = useState('2');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (plan) {
            setName(plan.name || '');
            setDisplayName(plan.display_name || '');
            setPriceMonthly(plan.price_monthly?.toString() || '0');
            setPriceYearly(plan.price_yearly?.toString() || '0');
            setMaxVehicles(plan.max_vehicles?.toString() || '5');
            setMaxDrivers(plan.max_drivers?.toString() || '5');
            setMaxUsers(plan.max_users?.toString() || '2');
        } else {
            setName('');
            setDisplayName('');
            setPriceMonthly('0');
            setPriceYearly('0');
            setMaxVehicles('5');
            setMaxDrivers('5');
            setMaxUsers('2');
        }
    }, [plan, visible]);

    const handleSave = async () => {
        if (!name || !displayName) {
            Alert.alert('Erro', 'Nome e nome de exibição são obrigatórios');
            return;
        }
        setLoading(true);
        await onSave({
            name,
            display_name: displayName,
            price_monthly: parseFloat(priceMonthly) || 0,
            price_yearly: parseFloat(priceYearly) || 0,
            max_vehicles: parseInt(maxVehicles) || 5,
            max_drivers: parseInt(maxDrivers) || 5,
            max_users: parseInt(maxUsers) || 2,
        });
        setLoading(false);
        onClose();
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
                            {plan ? 'Editar Plano' : 'Novo Plano'}
                        </Text>
                        <Pressable onPress={onClose} style={{ padding: 8 }}>
                            <FontAwesome name="times" size={20} color="#94a3b8" />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        <View style={{ gap: 14 }}>
                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Nome (slug)</Text>
                                <TextInput
                                    style={{
                                        backgroundColor: '#0f172a',
                                        borderRadius: 10,
                                        padding: 14,
                                        color: '#ffffff',
                                        borderWidth: 1,
                                        borderColor: '#334155',
                                    }}
                                    value={name}
                                    onChangeText={setName}
                                    placeholder="ex: pro"
                                    placeholderTextColor="#64748b"
                                    editable={!plan}
                                />
                            </View>

                            <View>
                                <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Nome de Exibição</Text>
                                <TextInput
                                    style={{
                                        backgroundColor: '#0f172a',
                                        borderRadius: 10,
                                        padding: 14,
                                        color: '#ffffff',
                                        borderWidth: 1,
                                        borderColor: '#334155',
                                    }}
                                    value={displayName}
                                    onChangeText={setDisplayName}
                                    placeholder="ex: Profissional"
                                    placeholderTextColor="#64748b"
                                />
                            </View>

                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Preço Mensal</Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: '#0f172a',
                                            borderRadius: 10,
                                            padding: 14,
                                            color: '#ffffff',
                                            borderWidth: 1,
                                            borderColor: '#334155',
                                        }}
                                        value={priceMonthly}
                                        onChangeText={setPriceMonthly}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 13 }}>Preço Anual</Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: '#0f172a',
                                            borderRadius: 10,
                                            padding: 14,
                                            color: '#ffffff',
                                            borderWidth: 1,
                                            borderColor: '#334155',
                                        }}
                                        value={priceYearly}
                                        onChangeText={setPriceYearly}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>

                            <Text style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>Limites</Text>
                            <View style={{ flexDirection: 'row', gap: 10 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 12 }}>Viaturas</Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: '#0f172a',
                                            borderRadius: 10,
                                            padding: 12,
                                            color: '#ffffff',
                                            borderWidth: 1,
                                            borderColor: '#334155',
                                            textAlign: 'center',
                                        }}
                                        value={maxVehicles}
                                        onChangeText={setMaxVehicles}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 12 }}>Motoristas</Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: '#0f172a',
                                            borderRadius: 10,
                                            padding: 12,
                                            color: '#ffffff',
                                            borderWidth: 1,
                                            borderColor: '#334155',
                                            textAlign: 'center',
                                        }}
                                        value={maxDrivers}
                                        onChangeText={setMaxDrivers}
                                        keyboardType="numeric"
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#94a3b8', marginBottom: 6, fontSize: 12 }}>Utilizadores</Text>
                                    <TextInput
                                        style={{
                                            backgroundColor: '#0f172a',
                                            borderRadius: 10,
                                            padding: 12,
                                            color: '#ffffff',
                                            borderWidth: 1,
                                            borderColor: '#334155',
                                            textAlign: 'center',
                                        }}
                                        value={maxUsers}
                                        onChangeText={setMaxUsers}
                                        keyboardType="numeric"
                                    />
                                </View>
                            </View>
                        </View>
                    </ScrollView>

                    <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                        <Pressable
                            onPress={onClose}
                            style={{
                                flex: 1,
                                padding: 14,
                                borderRadius: 12,
                                backgroundColor: '#334155',
                                alignItems: 'center',
                            }}
                        >
                            <Text style={{ color: '#ffffff', fontWeight: '500' }}>Cancelar</Text>
                        </Pressable>
                        <Pressable
                            onPress={handleSave}
                            disabled={loading}
                            style={{
                                flex: 1,
                                padding: 14,
                                borderRadius: 12,
                                backgroundColor: '#3b82f6',
                                alignItems: 'center',
                            }}
                        >
                            {loading ? (
                                <ActivityIndicator color="#ffffff" size="small" />
                            ) : (
                                <Text style={{ color: '#ffffff', fontWeight: '600' }}>Guardar</Text>
                            )}
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

function PlanCard({ plan, onEdit, onDelete, onToggle }: {
    plan: SubscriptionPlan;
    onEdit: () => void;
    onDelete: () => void;
    onToggle: () => void;
}) {
    return (
        <View style={{
            backgroundColor: '#1e293b',
            borderRadius: 16,
            padding: 16,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: plan.active ? '#334155' : '#ef444440',
        }}>
            {!plan.active && (
                <View style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    backgroundColor: '#ef444420',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                }}>
                    <Text style={{ color: '#ef4444', fontSize: 10, fontWeight: '600' }}>INACTIVO</Text>
                </View>
            )}

            <Text style={{ fontSize: 18, fontWeight: '700', color: '#ffffff' }}>
                {plan.display_name}
            </Text>
            <Text style={{ color: '#64748b', fontSize: 11, marginTop: 2 }}>
                {plan.name}
            </Text>

            <View style={{ marginTop: 12 }}>
                <Text style={{ fontSize: 26, fontWeight: '700', color: '#3b82f6' }}>
                    {formatMZN(plan.price_monthly)}
                </Text>
                <Text style={{ color: '#64748b', fontSize: 11 }}>/mês</Text>
            </View>

            <View style={{
                flexDirection: 'row',
                marginTop: 12,
                backgroundColor: '#0f172a',
                borderRadius: 10,
                padding: 12,
            }}>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{plan.max_vehicles}</Text>
                    <Text style={{ color: '#64748b', fontSize: 10 }}>Viaturas</Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#334155' }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{plan.max_drivers}</Text>
                    <Text style={{ color: '#64748b', fontSize: 10 }}>Motoristas</Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#334155' }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{plan.max_users}</Text>
                    <Text style={{ color: '#64748b', fontSize: 10 }}>Users</Text>
                </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                <Pressable
                    onPress={onEdit}
                    style={({ pressed }) => ({
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        backgroundColor: pressed ? '#334155' : '#0f172a',
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                    })}
                >
                    <FontAwesome name="pencil" size={12} color="#3b82f6" />
                    <Text style={{ color: '#3b82f6', marginLeft: 6, fontSize: 13 }}>Editar</Text>
                </Pressable>
                <Pressable
                    onPress={onToggle}
                    style={({ pressed }) => ({
                        flex: 1,
                        padding: 12,
                        borderRadius: 10,
                        backgroundColor: pressed ? '#334155' : '#0f172a',
                        alignItems: 'center',
                        flexDirection: 'row',
                        justifyContent: 'center',
                    })}
                >
                    <FontAwesome
                        name={plan.active ? 'eye-slash' : 'eye'}
                        size={12}
                        color={plan.active ? '#f59e0b' : '#22c55e'}
                    />
                    <Text style={{
                        color: plan.active ? '#f59e0b' : '#22c55e',
                        marginLeft: 6,
                        fontSize: 13
                    }}>
                        {plan.active ? 'Desactivar' : 'Activar'}
                    </Text>
                </Pressable>
                <Pressable
                    onPress={onDelete}
                    style={({ pressed }) => ({
                        padding: 12,
                        borderRadius: 10,
                        backgroundColor: pressed ? '#ef444420' : '#0f172a',
                        alignItems: 'center',
                    })}
                >
                    <FontAwesome name="trash" size={14} color="#ef4444" />
                </Pressable>
            </View>
        </View>
    );
}

export default function PlansScreen() {
    const { plans, loading, createPlan, updatePlan, deletePlan } = useAdminPlans();
    const [showModal, setShowModal] = useState(false);
    const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | undefined>();

    const handleEdit = (plan: SubscriptionPlan) => {
        setEditingPlan(plan);
        setShowModal(true);
    };

    const handleCreate = () => {
        setEditingPlan(undefined);
        setShowModal(true);
    };

    const handleSave = async (data: Partial<SubscriptionPlan>) => {
        if (editingPlan) {
            const { error } = await updatePlan(editingPlan.id, data);
            if (error) {
                Alert.alert('Erro', 'Não foi possível actualizar: ' + error.message);
            } else {
                Alert.alert('Sucesso', 'Plano actualizado!');
            }
        } else {
            const { error } = await createPlan(data as any);
            if (error) {
                Alert.alert('Erro', 'Não foi possível criar: ' + error.message);
            } else {
                Alert.alert('Sucesso', 'Plano criado!');
            }
        }
    };

    const handleDelete = (plan: SubscriptionPlan) => {
        Alert.alert(
            'Eliminar Plano',
            `Tens a certeza que queres eliminar "${plan.display_name}"? Esta acção não pode ser revertida.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deletePlan(plan.id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar: ' + error.message);
                        } else {
                            Alert.alert('Sucesso', 'Plano eliminado!');
                        }
                    }
                }
            ]
        );
    };

    const handleToggle = async (plan: SubscriptionPlan) => {
        const { error } = await updatePlan(plan.id, { active: !plan.active });
        if (error) {
            Alert.alert('Erro', 'Não foi possível alterar estado');
        }
    };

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
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <View>
                        <Text style={{ fontSize: 28, fontWeight: '700', color: '#ffffff' }}>
                            Planos
                        </Text>
                        <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>
                            Gerir planos de subscrição
                        </Text>
                    </View>
                </View>
            )}

            {/* Add Plan Button */}
            <Pressable
                onPress={handleCreate}
                style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: pressed ? '#2563eb' : '#3b82f6',
                    paddingVertical: 14,
                    borderRadius: 12,
                    marginBottom: 16,
                })}
            >
                <FontAwesome name="plus" size={14} color="#ffffff" />
                <Text style={{ color: '#ffffff', fontWeight: '600', marginLeft: 8 }}>Novo Plano</Text>
            </Pressable>

            {/* Plans List */}
            {plans.map((plan) => (
                <PlanCard
                    key={plan.id}
                    plan={plan}
                    onEdit={() => handleEdit(plan)}
                    onDelete={() => handleDelete(plan)}
                    onToggle={() => handleToggle(plan)}
                />
            ))}

            {plans.length === 0 && (
                <View style={{
                    backgroundColor: '#1e293b',
                    borderRadius: 16,
                    padding: 40,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#334155',
                }}>
                    <FontAwesome name="list-alt" size={40} color="#334155" />
                    <Text style={{ color: '#64748b', marginTop: 12 }}>
                        Nenhum plano criado
                    </Text>
                </View>
            )}

            <PlanModal
                visible={showModal}
                plan={editingPlan}
                onClose={() => setShowModal(false)}
                onSave={handleSave}
            />
        </ScrollView>
    );
}
