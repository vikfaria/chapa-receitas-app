import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useMembers, MemberRole, OrganizationMember } from '@/lib/members';

function MemberCard({
    member,
    isAdmin,
    isCurrentUser,
    onRemove,
    onChangeRole
}: {
    member: OrganizationMember;
    isAdmin: boolean;
    isCurrentUser: boolean;
    onRemove: () => void;
    onChangeRole: (role: MemberRole) => void;
}) {
    const isPending = member.status === 'pending';

    return (
        <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            borderLeftWidth: 4,
            borderLeftColor: member.role === 'admin' ? '#8b5cf6' : '#3b82f6',
        }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            backgroundColor: isPending ? '#fef3c7' : '#dcfce7',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 12,
                        }}>
                            <FontAwesome
                                name={isPending ? 'clock-o' : 'user'}
                                size={18}
                                color={isPending ? '#d97706' : '#22c55e'}
                            />
                        </View>
                        <View>
                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                                {member.user_name || member.invited_email?.split('@')[0] || 'Utilizador'}
                            </Text>
                            <Text style={{ fontSize: 13, color: '#6b7280' }}>
                                {member.user_email || member.invited_email}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Role Badge */}
                <View style={{
                    backgroundColor: member.role === 'admin' ? '#ede9fe' : '#dbeafe',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 12,
                }}>
                    <Text style={{
                        fontSize: 11,
                        fontWeight: '600',
                        color: member.role === 'admin' ? '#7c3aed' : '#2563eb',
                    }}>
                        {member.role === 'admin' ? 'ADMIN' : 'MEMBRO'}
                    </Text>
                </View>
            </View>

            {/* Status */}
            {isPending && (
                <View style={{
                    marginTop: 12,
                    backgroundColor: '#fef3c7',
                    padding: 8,
                    borderRadius: 8,
                    flexDirection: 'row',
                    alignItems: 'center',
                }}>
                    <FontAwesome name="clock-o" size={12} color="#d97706" />
                    <Text style={{ fontSize: 12, color: '#92400e', marginLeft: 6 }}>
                        Convite pendente — aguardando registo
                    </Text>
                </View>
            )}

            {/* Actions (only for admins and not for self) */}
            {isAdmin && !isCurrentUser && (
                <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
                    <Pressable
                        onPress={() => onChangeRole(member.role === 'admin' ? 'member' : 'admin')}
                        style={({ pressed }) => ({
                            flex: 1,
                            backgroundColor: pressed ? '#e5e7eb' : '#f3f4f6',
                            padding: 10,
                            borderRadius: 8,
                            alignItems: 'center',
                        })}
                    >
                        <Text style={{ fontSize: 13, color: '#374151', fontWeight: '500' }}>
                            {member.role === 'admin' ? 'Tornar Membro' : 'Tornar Admin'}
                        </Text>
                    </Pressable>
                    <Pressable
                        onPress={onRemove}
                        style={({ pressed }) => ({
                            backgroundColor: pressed ? '#fee2e2' : '#fef2f2',
                            padding: 10,
                            borderRadius: 8,
                            alignItems: 'center',
                            paddingHorizontal: 16,
                        })}
                    >
                        <FontAwesome name="trash-o" size={14} color="#ef4444" />
                    </Pressable>
                </View>
            )}

            {isCurrentUser && (
                <Text style={{ fontSize: 11, color: '#9ca3af', marginTop: 8 }}>
                    (Você)
                </Text>
            )}
        </View>
    );
}

function InviteModal({
    visible,
    onClose,
    onInvite,
    loading,
}: {
    visible: boolean;
    onClose: () => void;
    onInvite: (email: string, role: MemberRole) => void;
    loading: boolean;
}) {
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<MemberRole>('member');

    const handleInvite = () => {
        if (!email.trim() || !email.includes('@')) {
            Alert.alert('Erro', 'Introduza um email válido');
            return;
        }
        onInvite(email.trim(), role);
    };

    return (
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
                <View style={{
                    backgroundColor: '#ffffff',
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                    padding: 24,
                    paddingBottom: 40,
                }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>
                            Convidar Membro
                        </Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    {/* Email Input */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Email</Text>
                        <TextInput
                            value={email}
                            onChangeText={setEmail}
                            placeholder="exemplo@email.com"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            style={{
                                backgroundColor: '#f3f4f6',
                                borderRadius: 10,
                                padding: 14,
                                fontSize: 15,
                            }}
                        />
                    </View>

                    {/* Role Selector */}
                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 8 }}>Função</Text>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Pressable
                                onPress={() => setRole('member')}
                                style={{
                                    flex: 1,
                                    backgroundColor: role === 'member' ? '#3b82f6' : '#f3f4f6',
                                    padding: 14,
                                    borderRadius: 10,
                                    alignItems: 'center',
                                }}
                            >
                                <FontAwesome name="user" size={16} color={role === 'member' ? '#ffffff' : '#6b7280'} />
                                <Text style={{
                                    marginTop: 4,
                                    fontWeight: '600',
                                    color: role === 'member' ? '#ffffff' : '#374151'
                                }}>
                                    Membro
                                </Text>
                                <Text style={{
                                    fontSize: 11,
                                    color: role === 'member' ? '#bfdbfe' : '#9ca3af',
                                    marginTop: 2,
                                }}>
                                    Pode ver e editar
                                </Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setRole('admin')}
                                style={{
                                    flex: 1,
                                    backgroundColor: role === 'admin' ? '#8b5cf6' : '#f3f4f6',
                                    padding: 14,
                                    borderRadius: 10,
                                    alignItems: 'center',
                                }}
                            >
                                <FontAwesome name="shield" size={16} color={role === 'admin' ? '#ffffff' : '#6b7280'} />
                                <Text style={{
                                    marginTop: 4,
                                    fontWeight: '600',
                                    color: role === 'admin' ? '#ffffff' : '#374151'
                                }}>
                                    Admin
                                </Text>
                                <Text style={{
                                    fontSize: 11,
                                    color: role === 'admin' ? '#ddd6fe' : '#9ca3af',
                                    marginTop: 2,
                                }}>
                                    Acesso total
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* Invite Button */}
                    <Pressable
                        onPress={handleInvite}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: pressed ? '#16a34a' : '#22c55e',
                            padding: 16,
                            borderRadius: 12,
                            alignItems: 'center',
                            flexDirection: 'row',
                            justifyContent: 'center',
                            opacity: loading ? 0.7 : 1,
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                            <>
                                <FontAwesome name="send" size={16} color="#ffffff" />
                                <Text style={{ color: '#ffffff', fontWeight: '700', fontSize: 16, marginLeft: 8 }}>
                                    Enviar Convite
                                </Text>
                            </>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

export default function MembrosScreen() {
    const router = useRouter();
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteLoading, setInviteLoading] = useState(false);

    const {
        members,
        loading,
        isAdmin,
        getMemberStats,
        inviteMember,
        removeMember,
        updateRole,
    } = useMembers();

    const stats = getMemberStats();
    const currentUserId = members.find(m => m.role)?.user_id; // Get from context

    const handleInvite = async (email: string, role: MemberRole) => {
        setInviteLoading(true);
        const result = await inviteMember(email, role);
        setInviteLoading(false);

        if (result.error) {
            Alert.alert('Erro', result.error);
        } else {
            setShowInviteModal(false);
            Alert.alert('Sucesso', 'Convite enviado!');
        }
    };

    const handleRemove = (member: OrganizationMember) => {
        Alert.alert(
            'Remover Membro',
            `Tens a certeza que queres remover ${member.user_name || member.invited_email}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Remover',
                    style: 'destructive',
                    onPress: async () => {
                        const result = await removeMember(member.id);
                        if (result.error) {
                            Alert.alert('Erro', result.error);
                        }
                    },
                },
            ]
        );
    };

    const handleChangeRole = async (member: OrganizationMember, newRole: MemberRole) => {
        const result = await updateRole(member.id, newRole);
        if (result.error) {
            Alert.alert('Erro', result.error);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            {/* Header */}
            <View style={{
                backgroundColor: '#ffffff',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable onPress={() => router.back()} style={{ marginRight: 16 }}>
                        <FontAwesome name="arrow-left" size={20} color="#111827" />
                    </Pressable>
                    <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Equipa</Text>
                </View>

                {isAdmin() && (
                    <Pressable
                        onPress={() => setShowInviteModal(true)}
                        style={({ pressed }) => ({
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: pressed ? '#16a34a' : '#22c55e',
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            borderRadius: 8,
                        })}
                    >
                        <FontAwesome name="user-plus" size={14} color="#ffffff" />
                        <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 13, marginLeft: 6 }}>
                            Convidar
                        </Text>
                    </Pressable>
                )}
            </View>

            {/* Stats */}
            <View style={{
                flexDirection: 'row',
                padding: 16,
                gap: 12,
            }}>
                <View style={{ flex: 1, backgroundColor: '#ffffff', borderRadius: 12, padding: 16, alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, fontWeight: '700', color: '#111827' }}>{stats.total}</Text>
                    <Text style={{ fontSize: 12, color: '#6b7280' }}>Total</Text>
                </View>
                <View style={{ flex: 1, backgroundColor: '#ffffff', borderRadius: 12, padding: 16, alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, fontWeight: '700', color: '#22c55e' }}>{stats.active}</Text>
                    <Text style={{ fontSize: 12, color: '#6b7280' }}>Activos</Text>
                </View>
                <View style={{ flex: 1, backgroundColor: '#ffffff', borderRadius: 12, padding: 16, alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, fontWeight: '700', color: '#f59e0b' }}>{stats.pending}</Text>
                    <Text style={{ fontSize: 12, color: '#6b7280' }}>Pendentes</Text>
                </View>
            </View>

            {/* Members List */}
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingTop: 0 }}>
                {loading ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#22c55e" />
                    </View>
                ) : members.length === 0 ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <FontAwesome name="users" size={48} color="#d1d5db" />
                        <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280' }}>
                            Nenhum membro ainda
                        </Text>
                        {isAdmin() && (
                            <Pressable
                                onPress={() => setShowInviteModal(true)}
                                style={{ marginTop: 16 }}
                            >
                                <Text style={{ color: '#22c55e', fontWeight: '600' }}>
                                    Convidar primeiro membro
                                </Text>
                            </Pressable>
                        )}
                    </View>
                ) : (
                    members.map(member => (
                        <MemberCard
                            key={member.id}
                            member={member}
                            isAdmin={isAdmin()}
                            isCurrentUser={member.user_id === currentUserId}
                            onRemove={() => handleRemove(member)}
                            onChangeRole={(role) => handleChangeRole(member, role)}
                        />
                    ))
                )}
            </ScrollView>

            {/* Invite Modal */}
            <InviteModal
                visible={showInviteModal}
                onClose={() => setShowInviteModal(false)}
                onInvite={handleInvite}
                loading={inviteLoading}
            />
        </SafeAreaView>
    );
}
