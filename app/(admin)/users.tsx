import { View, Text, ScrollView, ActivityIndicator, TextInput, Dimensions } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useAdminUsers } from '@/lib/admin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_MOBILE = SCREEN_WIDTH < 768;

function UserCard({ user }: { user: any }) {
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
                    backgroundColor: '#334155',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                }}>
                    <FontAwesome name="user" size={18} color="#94a3b8" />
                </View>

                <View style={{ flex: 1 }}>
                    <Text style={{ color: '#ffffff', fontWeight: '500', fontSize: 14 }} numberOfLines={1}>
                        {user.organization?.name || 'Sem organização'}
                    </Text>
                    <Text style={{ color: '#64748b', fontSize: 11, marginTop: 2 }} numberOfLines={1}>
                        {user.user_id?.substring(0, 16)}...
                    </Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                    <View style={{
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 10,
                        backgroundColor: user.role === 'owner' ? '#3b82f620' : '#64748b20',
                    }}>
                        <Text style={{
                            fontSize: 11,
                            fontWeight: '500',
                            color: user.role === 'owner' ? '#3b82f6' : '#94a3b8',
                        }}>
                            {user.role || 'member'}
                        </Text>
                    </View>
                    <Text style={{ color: '#64748b', fontSize: 10, marginTop: 4 }}>
                        {new Date(user.created_at).toLocaleDateString('pt-PT')}
                    </Text>
                </View>
            </View>

            {user.organization && (
                <View style={{
                    marginTop: 10,
                    backgroundColor: '#0f172a',
                    borderRadius: 8,
                    padding: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                }}>
                    <View style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 6,
                        backgroundColor: user.organization.status === 'active' ? '#22c55e20' : '#ef444420',
                    }}>
                        <Text style={{
                            fontSize: 10,
                            fontWeight: '500',
                            color: user.organization.status === 'active' ? '#22c55e' : '#ef4444',
                        }}>
                            {user.organization.status === 'active' ? 'Org. Activa' : 'Org. Suspensa'}
                        </Text>
                    </View>
                </View>
            )}
        </View>
    );
}

export default function UsersScreen() {
    const { users, loading, fetchUsers } = useAdminUsers();
    const [search, setSearch] = useState('');

    const filteredUsers = users.filter(u =>
        u.organization?.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.user_id?.toLowerCase().includes(search.toLowerCase())
    );

    // Stats
    const ownerCount = users.filter(u => u.role === 'owner').length;
    const memberCount = users.filter(u => u.role !== 'owner').length;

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
                        Utilizadores
                    </Text>
                    <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>
                        {users.length} membros de organizações
                    </Text>
                </View>
            )}

            {/* Stats */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
                <View style={{
                    flex: 1,
                    backgroundColor: '#1e293b',
                    borderRadius: 12,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: '#334155',
                    alignItems: 'center',
                }}>
                    <Text style={{ color: '#3b82f6', fontSize: 22, fontWeight: '700' }}>{ownerCount}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Owners</Text>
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
                    <Text style={{ color: '#8b5cf6', fontSize: 22, fontWeight: '700' }}>{memberCount}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Membros</Text>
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
                    <Text style={{ color: '#22c55e', fontSize: 22, fontWeight: '700' }}>{users.length}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Total</Text>
                </View>
            </View>

            {/* Search */}
            <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#1e293b',
                borderRadius: 12,
                paddingHorizontal: 14,
                marginBottom: 16,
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
                    placeholder="Pesquisar por organização..."
                    placeholderTextColor="#64748b"
                    value={search}
                    onChangeText={setSearch}
                />
            </View>

            {/* Users List */}
            {filteredUsers.length === 0 ? (
                <View style={{
                    backgroundColor: '#1e293b',
                    borderRadius: 16,
                    padding: 40,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#334155',
                }}>
                    <FontAwesome name="users" size={40} color="#334155" />
                    <Text style={{ color: '#64748b', marginTop: 12 }}>
                        Nenhum utilizador encontrado
                    </Text>
                </View>
            ) : (
                filteredUsers.map((user) => (
                    <UserCard key={user.id} user={user} />
                ))
            )}
        </ScrollView>
    );
}
