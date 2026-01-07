import { View, Text, ScrollView, ActivityIndicator, Pressable, Dimensions } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useAdminLogs, SystemLog } from '@/lib/admin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_MOBILE = SCREEN_WIDTH < 768;

const ACTION_COLORS: Record<string, string> = {
    create: '#22c55e',
    update: '#3b82f6',
    delete: '#ef4444',
    suspend: '#f59e0b',
    activate: '#10b981',
    login: '#8b5cf6',
    impersonate: '#ec4899',
};

const ACTION_ICONS: Record<string, string> = {
    create: 'plus',
    update: 'pencil',
    delete: 'trash',
    suspend: 'ban',
    activate: 'check',
    login: 'sign-in',
    impersonate: 'user-secret',
};

const ENTITY_LABELS: Record<string, string> = {
    organization: 'Organização',
    user: 'Utilizador',
    subscription: 'Subscrição',
    payment: 'Pagamento',
    subscription_plan: 'Plano',
};

function LogCard({ log }: { log: SystemLog }) {
    const color = ACTION_COLORS[log.action] || '#64748b';
    const icon = ACTION_ICONS[log.action] || 'cog';

    return (
        <View style={{
            backgroundColor: '#1e293b',
            borderRadius: 12,
            padding: 14,
            marginBottom: 10,
            borderWidth: 1,
            borderColor: '#334155',
            borderLeftWidth: 3,
            borderLeftColor: color,
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                <View style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: `${color}20`,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                }}>
                    <FontAwesome name={icon as any} size={14} color={color} />
                </View>

                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                        <View style={{
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 6,
                            backgroundColor: `${color}20`,
                            marginRight: 8,
                        }}>
                            <Text style={{
                                fontSize: 10,
                                fontWeight: '600',
                                color: color,
                                textTransform: 'uppercase',
                            }}>
                                {log.action}
                            </Text>
                        </View>
                        <Text style={{ color: '#94a3b8', fontSize: 12 }}>
                            {ENTITY_LABELS[log.entity_type] || log.entity_type}
                        </Text>
                    </View>

                    {log.entity_id && (
                        <Text style={{ color: '#64748b', fontSize: 10, marginTop: 4 }} numberOfLines={1}>
                            ID: {log.entity_id.substring(0, 16)}...
                        </Text>
                    )}

                    {log.details && Object.keys(log.details).length > 0 && (
                        <View style={{
                            backgroundColor: '#0f172a',
                            borderRadius: 6,
                            padding: 8,
                            marginTop: 8,
                        }}>
                            <Text style={{ color: '#64748b', fontSize: 10 }} numberOfLines={2}>
                                {JSON.stringify(log.details, null, 0).substring(0, 100)}
                            </Text>
                        </View>
                    )}
                </View>

                <Text style={{ color: '#64748b', fontSize: 10 }}>
                    {new Date(log.created_at).toLocaleString('pt-PT', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                </Text>
            </View>
        </View>
    );
}

export default function LogsScreen() {
    const { logs, loading, fetchLogs } = useAdminLogs();
    const [filter, setFilter] = useState<string | null>(null);

    const entities = [...new Set(logs.map(l => l.entity_type))];
    const filteredLogs = filter ? logs.filter(l => l.entity_type === filter) : logs;

    // Stats
    const todayCount = logs.filter(l => {
        const d = new Date(l.created_at);
        const now = new Date();
        return d.toDateString() === now.toDateString();
    }).length;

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
                            Logs do Sistema
                        </Text>
                        <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>
                            {logs.length} acções registadas
                        </Text>
                    </View>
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
                    <Text style={{ color: '#3b82f6', fontSize: 22, fontWeight: '700' }}>{todayCount}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Hoje</Text>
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
                    <Text style={{ color: '#22c55e', fontSize: 22, fontWeight: '700' }}>{logs.length}</Text>
                    <Text style={{ color: '#64748b', fontSize: 11 }}>Total</Text>
                </View>
            </View>

            {/* Filters */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                <Pressable
                    onPress={() => setFilter(null)}
                    style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 20,
                        marginRight: 8,
                        backgroundColor: !filter ? '#3b82f6' : '#1e293b',
                        borderWidth: 1,
                        borderColor: !filter ? '#3b82f6' : '#334155',
                    }}
                >
                    <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '500' }}>Todos</Text>
                </Pressable>
                {entities.map((entity) => (
                    <Pressable
                        key={entity}
                        onPress={() => setFilter(entity)}
                        style={{
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            borderRadius: 20,
                            marginRight: 8,
                            backgroundColor: filter === entity ? '#3b82f6' : '#1e293b',
                            borderWidth: 1,
                            borderColor: filter === entity ? '#3b82f6' : '#334155',
                        }}
                    >
                        <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '500' }}>
                            {ENTITY_LABELS[entity] || entity}
                        </Text>
                    </Pressable>
                ))}
            </ScrollView>

            {/* Logs List */}
            {filteredLogs.length === 0 ? (
                <View style={{
                    backgroundColor: '#1e293b',
                    borderRadius: 16,
                    padding: 40,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#334155',
                }}>
                    <FontAwesome name="history" size={40} color="#334155" />
                    <Text style={{ color: '#64748b', marginTop: 12 }}>
                        Nenhum log encontrado
                    </Text>
                </View>
            ) : (
                filteredLogs.map((log) => (
                    <LogCard key={log.id} log={log} />
                ))
            )}

            {/* Refresh */}
            <Pressable
                onPress={() => fetchLogs()}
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
