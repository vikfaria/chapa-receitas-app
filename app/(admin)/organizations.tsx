import { View, Text, ScrollView, ActivityIndicator, Pressable, TextInput, Alert, Dimensions } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useAdminOrganizations, OrganizationWithDetails } from '@/lib/admin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_MOBILE = SCREEN_WIDTH < 768;

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

function OrgCard({ org, onSuspend, onActivate }: {
    org: OrganizationWithDetails;
    onSuspend: () => void;
    onActivate: () => void;
}) {
    return (
        <View style={{
            backgroundColor: '#1e293b',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: org.status === 'suspended' ? '#ef444440' : '#334155',
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        backgroundColor: '#334155',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                    }}>
                        <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 14 }}>
                            {org.name.substring(0, 2).toUpperCase()}
                        </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 15 }} numberOfLines={1}>
                            {org.name}
                        </Text>
                        <Text style={{ color: '#64748b', fontSize: 12, marginTop: 2 }} numberOfLines={1}>
                            {org.email || 'Sem email'}
                        </Text>
                    </View>
                </View>
                <View style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 12,
                    backgroundColor: org.status === 'active' ? '#22c55e20' : '#ef444420',
                }}>
                    <Text style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: org.status === 'active' ? '#22c55e' : '#ef4444',
                    }}>
                        {org.status === 'active' ? 'Activa' : 'Suspensa'}
                    </Text>
                </View>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '600' }}>{org.vehicles_count || 0}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Viaturas</Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#334155' }} />
                <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '600' }}>{org.drivers_count || 0}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Motoristas</Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#334155' }} />
                <View style={{ alignItems: 'center', flex: 1 }}>
                    <Text style={{ color: '#ffffff', fontSize: 18, fontWeight: '600' }}>{org.members_count || 0}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Membros</Text>
                </View>
            </View>

            <View style={{
                backgroundColor: '#0f172a',
                borderRadius: 8,
                padding: 10,
                marginBottom: 12,
                flexDirection: 'row',
                alignItems: 'center',
            }}>
                <FontAwesome name="list-alt" size={12} color="#64748b" style={{ marginRight: 8 }} />
                <Text style={{ color: '#94a3b8', fontSize: 12 }}>
                    Plano: {org.subscription?.plan?.display_name || 'Trial'}
                </Text>
            </View>

            <Pressable
                onPress={org.status === 'active' ? onSuspend : onActivate}
                style={({ pressed }) => ({
                    padding: 12,
                    borderRadius: 8,
                    backgroundColor: pressed ? '#334155' : org.status === 'active' ? '#ef444420' : '#22c55e20',
                    alignItems: 'center',
                    flexDirection: 'row',
                    justifyContent: 'center',
                })}
            >
                <FontAwesome
                    name={org.status === 'active' ? 'ban' : 'check'}
                    size={14}
                    color={org.status === 'active' ? '#ef4444' : '#22c55e'}
                />
                <Text style={{
                    color: org.status === 'active' ? '#ef4444' : '#22c55e',
                    fontWeight: '500',
                    marginLeft: 8,
                }}>
                    {org.status === 'active' ? 'Suspender' : 'Activar'}
                </Text>
            </Pressable>
        </View>
    );
}

export default function OrganizationsScreen() {
    const { organizations, loading, suspendOrganization, activateOrganization, fetchOrganizations } = useAdminOrganizations();
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'all' | 'active' | 'suspended'>('all');

    const filteredOrgs = organizations.filter(org => {
        const matchesSearch = org.name.toLowerCase().includes(search.toLowerCase()) ||
            org.email?.toLowerCase().includes(search.toLowerCase());
        const matchesFilter = filter === 'all' ||
            (filter === 'active' && org.status === 'active') ||
            (filter === 'suspended' && org.status === 'suspended');
        return matchesSearch && matchesFilter;
    });

    const handleSuspend = (org: OrganizationWithDetails) => {
        Alert.alert(
            'Suspender Organização',
            `Tens a certeza que queres suspender "${org.name}"? Os utilizadores não poderão aceder à conta.`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Suspender',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await suspendOrganization(org.id, 'Suspenso pelo admin');
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível suspender: ' + error.message);
                        } else {
                            Alert.alert('Sucesso', `"${org.name}" foi suspensa.`);
                        }
                    }
                }
            ]
        );
    };

    const handleActivate = async (org: OrganizationWithDetails) => {
        const { error } = await activateOrganization(org.id);
        if (error) {
            Alert.alert('Erro', 'Não foi possível activar: ' + error.message);
        } else {
            Alert.alert('Sucesso', `"${org.name}" foi activada.`);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#3b82f6" />
            </View>
        );
    }

    const activeCount = organizations.filter(o => o.status === 'active').length;
    const suspendedCount = organizations.filter(o => o.status === 'suspended').length;

    return (
        <ScrollView
            style={{ flex: 1, backgroundColor: '#0f172a' }}
            contentContainerStyle={{ padding: 16 }}
        >
            {/* Header */}
            {!IS_MOBILE && (
                <View style={{ marginBottom: 24 }}>
                    <Text style={{ fontSize: 28, fontWeight: '700', color: '#ffffff' }}>
                        Organizações
                    </Text>
                    <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>
                        {organizations.length} organizações registadas
                    </Text>
                </View>
            )}

            {/* Stats */}
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
                <View style={{
                    flex: 1,
                    backgroundColor: '#1e293b',
                    borderRadius: 12,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: '#334155',
                    alignItems: 'center',
                }}>
                    <Text style={{ color: '#22c55e', fontSize: 22, fontWeight: '700' }}>{activeCount}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Activas</Text>
                </View>
                <View style={{
                    flex: 1,
                    backgroundColor: '#1e293b',
                    borderRadius: 12,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: '#334155',
                    alignItems: 'center',
                }}>
                    <Text style={{ color: '#ef4444', fontSize: 22, fontWeight: '700' }}>{suspendedCount}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Suspensas</Text>
                </View>
            </View>

            {/* Search */}
            <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#1e293b',
                borderRadius: 12,
                paddingHorizontal: 14,
                marginBottom: 12,
                borderWidth: 1,
                borderColor: '#334155',
            }}>
                <FontAwesome name="search" size={14} color="#64748b" />
                <TextInput
                    style={{
                        flex: 1,
                        paddingVertical: 12,
                        paddingHorizontal: 10,
                        color: '#ffffff',
                        fontSize: 14,
                    }}
                    placeholder="Pesquisar organizações..."
                    placeholderTextColor="#64748b"
                    value={search}
                    onChangeText={setSearch}
                />
                {search.length > 0 && (
                    <Pressable onPress={() => setSearch('')}>
                        <FontAwesome name="times-circle" size={16} color="#64748b" />
                    </Pressable>
                )}
            </View>

            {/* Filter */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                {(['all', 'active', 'suspended'] as const).map((f) => (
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
                            {f === 'all' ? 'Todas' : f === 'active' ? 'Activas' : 'Suspensas'}
                        </Text>
                    </Pressable>
                ))}
            </View>

            {/* Organizations List */}
            {filteredOrgs.length === 0 ? (
                <View style={{
                    backgroundColor: '#1e293b',
                    borderRadius: 16,
                    padding: 40,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#334155',
                }}>
                    <FontAwesome name="building" size={40} color="#334155" />
                    <Text style={{ color: '#64748b', marginTop: 12, textAlign: 'center' }}>
                        {search ? 'Nenhuma organização encontrada' : 'Sem organizações'}
                    </Text>
                </View>
            ) : (
                filteredOrgs.map((org) => (
                    <OrgCard
                        key={org.id}
                        org={org}
                        onSuspend={() => handleSuspend(org)}
                        onActivate={() => handleActivate(org)}
                    />
                ))
            )}

            {/* Refresh button */}
            <Pressable
                onPress={() => fetchOrganizations()}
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
        </ScrollView>
    );
}
