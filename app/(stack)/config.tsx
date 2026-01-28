import { View, Text, ScrollView, Pressable, Switch, TextInput, Modal, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useSettings } from '@/lib/settings';
import { useAuth } from '@/lib/auth';

function SettingsSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View style={{ marginBottom: 24 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#6b7280', marginBottom: 8, marginLeft: 4 }}>
                {title}
            </Text>
            <View style={{ backgroundColor: '#ffffff', borderRadius: 12, overflow: 'hidden' }}>
                {children}
            </View>
        </View>
    );
}

function SettingsRow({
    icon,
    label,
    value,
    onPress,
    rightElement,
    showChevron = true,
}: {
    icon: string;
    label: string;
    value?: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
    showChevron?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={!onPress}
            style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                padding: 16,
                backgroundColor: pressed && onPress ? '#f9fafb' : '#ffffff',
            })}
        >
            <View style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: '#f3f4f6',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
            }}>
                <FontAwesome name={icon as any} size={16} color="#6b7280" />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, color: '#111827' }}>{label}</Text>
                {value && <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{value}</Text>}
            </View>
            {rightElement}
            {showChevron && onPress && (
                <FontAwesome name="chevron-right" size={14} color="#d1d5db" style={{ marginLeft: 8 }} />
            )}
        </Pressable>
    );
}

function Divider() {
    return <View style={{ height: 1, backgroundColor: '#f3f4f6', marginLeft: 60 }} />;
}

// Modal para editar organização
function EditOrgModal({
    visible,
    onClose,
    organization,
    onSave,
}: {
    visible: boolean;
    onClose: () => void;
    organization: any;
    onSave: (data: any) => Promise<void>;
}) {
    const [name, setName] = useState(organization?.name || '');
    const [phone, setPhone] = useState(organization?.phone || '');
    const [loading, setLoading] = useState(false);

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert('Erro', 'Nome é obrigatório');
            return;
        }
        setLoading(true);
        await onSave({ name: name.trim(), phone: phone.trim() || null });
        setLoading(false);
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>Editar Empresa</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Nome da empresa *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            value={name}
                            onChangeText={setName}
                            placeholder="Ex: Transportes ABC"
                        />
                    </View>

                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Telefone</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            value={phone}
                            onChangeText={setPhone}
                            placeholder="Ex: +258 84 123 4567"
                            keyboardType="phone-pad"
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
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>Guardar</Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

export default function ConfigScreen() {
    const router = useRouter();
    const { signOut } = useAuth();
    const {
        organization,
        notifications,
        appSettings,
        loading,
        user,
        updateNotifications,
        updateAppSettings,
        updateOrganization,
    } = useSettings();

    const [showEditOrg, setShowEditOrg] = useState(false);

    const handleUpdateOrg = async (data: any) => {
        const { error } = await updateOrganization(data);
        if (error) {
            Alert.alert('Erro', 'Não foi possível actualizar');
        }
    };

    const handleLogout = () => {
        Alert.alert(
            'Terminar sessão',
            'Tens a certeza que queres sair?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Sair',
                    style: 'destructive',
                    onPress: () => signOut(),
                },
            ]
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#22c55e" />
            </SafeAreaView>
        );
    }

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
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Configurações</Text>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {/* Conta */}
                <SettingsSection title="CONTA">
                    <SettingsRow
                        icon="user"
                        label={user?.user_metadata?.name || 'Utilizador'}
                        value={user?.email}
                        showChevron={false}
                    />
                    <Divider />
                    <SettingsRow
                        icon="building"
                        label={organization?.name || 'Empresa'}
                        value="Tocar para editar"
                        onPress={() => setShowEditOrg(true)}
                    />
                    <Divider />
                    <SettingsRow
                        icon="users"
                        label="Equipa"
                        value="Gerir membros"
                        onPress={() => router.push('/(stack)/membros')}
                    />
                </SettingsSection>

                {/* Notificações */}
                <SettingsSection title="NOTIFICAÇÕES">
                    <SettingsRow
                        icon="bell"
                        label="Lembrete diário"
                        value="Lembra de registar entregas"
                        rightElement={
                            <Switch
                                value={notifications.dailyReminder}
                                onValueChange={(v) => updateNotifications({ dailyReminder: v })}
                                trackColor={{ false: '#e5e7eb', true: '#22c55e' }}
                            />
                        }
                        showChevron={false}
                    />
                    <Divider />
                    <SettingsRow
                        icon="file-text"
                        label="Documentos a expirar"
                        value="Alertar antes de expirar"
                        rightElement={
                            <Switch
                                value={notifications.documentExpiry}
                                onValueChange={(v) => updateNotifications({ documentExpiry: v })}
                                trackColor={{ false: '#e5e7eb', true: '#22c55e' }}
                            />
                        }
                        showChevron={false}
                    />
                    <Divider />
                    <SettingsRow
                        icon="wrench"
                        label="Alertas de manutenção"
                        rightElement={
                            <Switch
                                value={notifications.maintenanceAlert}
                                onValueChange={(v) => updateNotifications({ maintenanceAlert: v })}
                                trackColor={{ false: '#e5e7eb', true: '#22c55e' }}
                            />
                        }
                        showChevron={false}
                    />
                    <Divider />
                    <SettingsRow
                        icon="exclamation-triangle"
                        label="Alertas de dívidas"
                        rightElement={
                            <Switch
                                value={notifications.debtAlert}
                                onValueChange={(v) => updateNotifications({ debtAlert: v })}
                                trackColor={{ false: '#e5e7eb', true: '#22c55e' }}
                            />
                        }
                        showChevron={false}
                    />
                </SettingsSection>

                {/* App */}
                <SettingsSection title="APLICAÇÃO">
                    <SettingsRow
                        icon="money"
                        label="Moeda"
                        value={appSettings.currency}
                        showChevron={false}
                    />
                    <Divider />
                    <SettingsRow
                        icon="globe"
                        label="Idioma"
                        value={appSettings.language === 'pt' ? 'Português' : 'English'}
                        showChevron={false}
                    />
                </SettingsSection>

                {/* Sobre */}
                <SettingsSection title="SOBRE">
                    <SettingsRow
                        icon="info-circle"
                        label="Versão"
                        value="1.0.0"
                        showChevron={false}
                    />
                    <Divider />
                    <SettingsRow
                        icon="question-circle"
                        label="Ajuda e Suporte"
                        onPress={() => { }}
                    />
                </SettingsSection>

                {/* Logout */}
                <Pressable
                    onPress={handleLogout}
                    style={({ pressed }) => ({
                        backgroundColor: pressed ? '#fee2e2' : '#ffffff',
                        borderRadius: 12,
                        padding: 16,
                        alignItems: 'center',
                        marginTop: 8,
                    })}
                >
                    <Text style={{ color: '#ef4444', fontSize: 16, fontWeight: '600' }}>Terminar Sessão</Text>
                </Pressable>

                <Text style={{ textAlign: 'center', color: '#9ca3af', fontSize: 12, marginTop: 24 }}>
                    Chapa & Receitas MZ © 2024
                </Text>
            </ScrollView>

            {/* Modal */}
            <EditOrgModal
                visible={showEditOrg}
                onClose={() => setShowEditOrg(false)}
                organization={organization}
                onSave={handleUpdateOrg}
            />
        </SafeAreaView>
    );
}
