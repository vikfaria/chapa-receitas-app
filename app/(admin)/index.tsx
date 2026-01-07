import { View, Text, ScrollView, ActivityIndicator, Dimensions, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { useAdminOrganizations, useAdminPayments, useAdminPlans } from '@/lib/admin';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_MOBILE = SCREEN_WIDTH < 768;

function formatMZN(valor: number): string {
    if (valor >= 1000000) {
        return (valor / 1000000).toFixed(1) + 'M MZN';
    } else if (valor >= 1000) {
        return (valor / 1000).toFixed(0) + 'K MZN';
    }
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

function StatCard({
    title,
    value,
    icon,
    color,
    subtitle,
    compact,
}: {
    title: string;
    value: string | number;
    icon: string;
    color: string;
    subtitle?: string;
    compact?: boolean;
}) {
    return (
        <View style={{
            flex: compact ? undefined : 1,
            width: compact ? '48%' : undefined,
            backgroundColor: '#1e293b',
            borderRadius: 16,
            padding: compact ? 16 : 20,
            marginBottom: compact ? 12 : 0,
            borderWidth: 1,
            borderColor: '#334155',
        }}>
            <View style={{
                width: compact ? 40 : 48,
                height: compact ? 40 : 48,
                borderRadius: compact ? 10 : 12,
                backgroundColor: `${color}20`,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: compact ? 12 : 16,
            }}>
                <FontAwesome name={icon as any} size={compact ? 18 : 22} color={color} />
            </View>
            <Text style={{ fontSize: compact ? 22 : 28, fontWeight: '700', color: '#ffffff' }}>
                {value}
            </Text>
            <Text style={{ fontSize: compact ? 12 : 14, color: '#94a3b8', marginTop: 4 }}>
                {title}
            </Text>
            {subtitle && (
                <Text style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                    {subtitle}
                </Text>
            )}
        </View>
    );
}

function QuickAction({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => ({
                flex: 1,
                backgroundColor: pressed ? '#334155' : '#1e293b',
                borderRadius: 12,
                padding: 16,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#334155',
            })}
        >
            <View style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: `${color}20`,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8,
            }}>
                <FontAwesome name={icon as any} size={20} color={color} />
            </View>
            <Text style={{ fontSize: 12, color: '#e2e8f0', textAlign: 'center' }}>{label}</Text>
        </Pressable>
    );
}

export default function AdminDashboard() {
    const router = useRouter();
    const { organizations, loading: orgsLoading } = useAdminOrganizations();
    const { payments, loading: paymentsLoading } = useAdminPayments();
    const { plans, loading: plansLoading } = useAdminPlans();

    const loading = orgsLoading || paymentsLoading || plansLoading;

    // Calculate stats
    const totalOrgs = organizations.length;
    const activeOrgs = organizations.filter(o => o.status === 'active').length;
    const suspendedOrgs = organizations.filter(o => o.status === 'suspended').length;

    const totalRevenue = payments
        .filter(p => p.status === 'completed')
        .reduce((acc, p) => acc + (p.amount || 0), 0);

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRevenue = payments
        .filter(p => p.status === 'completed' && new Date(p.created_at) >= startOfMonth)
        .reduce((acc, p) => acc + (p.amount || 0), 0);

    const totalVehicles = organizations.reduce((acc, o) => acc + (o.vehicles_count || 0), 0);
    const totalDrivers = organizations.reduce((acc, o) => acc + (o.drivers_count || 0), 0);

    // Recent activity
    const recentOrgs = organizations.slice(0, 3);
    const recentPayments = payments.slice(0, 3);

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
            contentContainerStyle={{ padding: IS_MOBILE ? 16 : 24 }}
        >
            {/* Header - only on tablet */}
            {!IS_MOBILE && (
                <View style={{ marginBottom: 32 }}>
                    <Text style={{ fontSize: 28, fontWeight: '700', color: '#ffffff' }}>
                        Dashboard
                    </Text>
                    <Text style={{ fontSize: 14, color: '#94a3b8', marginTop: 4 }}>
                        Visão geral do sistema
                    </Text>
                </View>
            )}

            {/* Stats - Mobile: 2x2 grid, Tablet: row */}
            {IS_MOBILE ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 }}>
                    <StatCard
                        title="Organizações"
                        value={totalOrgs}
                        icon="building"
                        color="#22c55e"
                        subtitle={`${activeOrgs} activas`}
                        compact
                    />
                    <StatCard
                        title="Este Mês"
                        value={formatMZN(monthlyRevenue)}
                        icon="calendar"
                        color="#3b82f6"
                        compact
                    />
                    <StatCard
                        title="Viaturas"
                        value={totalVehicles}
                        icon="car"
                        color="#8b5cf6"
                        compact
                    />
                    <StatCard
                        title="Motoristas"
                        value={totalDrivers}
                        icon="users"
                        color="#f59e0b"
                        compact
                    />
                </View>
            ) : (
                <>
                    <View style={{ flexDirection: 'row', gap: 16, marginBottom: 16 }}>
                        <StatCard
                            title="Organizações"
                            value={totalOrgs}
                            icon="building"
                            color="#22c55e"
                            subtitle={`${activeOrgs} activas • ${suspendedOrgs} suspensas`}
                        />
                        <StatCard
                            title="Receita Total"
                            value={formatMZN(totalRevenue)}
                            icon="money"
                            color="#10b981"
                        />
                        <StatCard
                            title="Este Mês"
                            value={formatMZN(monthlyRevenue)}
                            icon="calendar"
                            color="#3b82f6"
                        />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 16, marginBottom: 32 }}>
                        <StatCard title="Viaturas" value={totalVehicles} icon="car" color="#8b5cf6" />
                        <StatCard title="Motoristas" value={totalDrivers} icon="users" color="#f59e0b" />
                        <StatCard title="Planos Activos" value={plans.filter(p => p.active).length} icon="list-alt" color="#ec4899" />
                    </View>
                </>
            )}

            {/* Quick Actions - Mobile only */}
            {IS_MOBILE && (
                <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
                    <QuickAction
                        icon="building"
                        label="Organizações"
                        color="#22c55e"
                        onPress={() => router.push('/(admin)/organizations')}
                    />
                    <QuickAction
                        icon="credit-card"
                        label="Pagamentos"
                        color="#10b981"
                        onPress={() => router.push('/(admin)/payments')}
                    />
                    <QuickAction
                        icon="list-alt"
                        label="Planos"
                        color="#f59e0b"
                        onPress={() => router.push('/(admin)/plans')}
                    />
                </View>
            )}

            {/* Recent Organizations */}
            <View style={{
                backgroundColor: '#1e293b',
                borderRadius: 16,
                padding: IS_MOBILE ? 16 : 20,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#334155',
            }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#ffffff' }}>
                        Organizações Recentes
                    </Text>
                    <Pressable onPress={() => router.push('/(admin)/organizations')}>
                        <Text style={{ fontSize: 13, color: '#3b82f6' }}>Ver todas →</Text>
                    </Pressable>
                </View>
                {recentOrgs.length === 0 ? (
                    <Text style={{ color: '#64748b', textAlign: 'center', paddingVertical: 20 }}>
                        Nenhuma organização
                    </Text>
                ) : (
                    recentOrgs.map((org, index) => (
                        <View
                            key={org.id}
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                paddingVertical: 12,
                                borderTopWidth: index > 0 ? 1 : 0,
                                borderTopColor: '#334155',
                            }}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                                <View style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 18,
                                    backgroundColor: '#334155',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginRight: 12,
                                }}>
                                    <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 12 }}>
                                        {org.name.substring(0, 2).toUpperCase()}
                                    </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ color: '#ffffff', fontWeight: '500', fontSize: 14 }} numberOfLines={1}>
                                        {org.name}
                                    </Text>
                                    <Text style={{ color: '#64748b', fontSize: 11 }}>
                                        {org.vehicles_count} viaturas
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
                                    fontWeight: '500',
                                    color: org.status === 'active' ? '#22c55e' : '#ef4444',
                                }}>
                                    {org.status === 'active' ? 'Activa' : 'Suspensa'}
                                </Text>
                            </View>
                        </View>
                    ))
                )}
            </View>

            {/* Recent Payments */}
            <View style={{
                backgroundColor: '#1e293b',
                borderRadius: 16,
                padding: IS_MOBILE ? 16 : 20,
                borderWidth: 1,
                borderColor: '#334155',
                marginBottom: 24,
            }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#ffffff' }}>
                        Pagamentos Recentes
                    </Text>
                    <Pressable onPress={() => router.push('/(admin)/payments')}>
                        <Text style={{ fontSize: 13, color: '#3b82f6' }}>Ver todos →</Text>
                    </Pressable>
                </View>
                {recentPayments.length === 0 ? (
                    <Text style={{ color: '#64748b', textAlign: 'center', paddingVertical: 20 }}>
                        Nenhum pagamento registado
                    </Text>
                ) : (
                    recentPayments.map((payment, index) => (
                        <View
                            key={payment.id}
                            style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                paddingVertical: 12,
                                borderTopWidth: index > 0 ? 1 : 0,
                                borderTopColor: '#334155',
                            }}
                        >
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: '#ffffff', fontWeight: '500', fontSize: 14 }} numberOfLines={1}>
                                    {payment.organization?.name || 'N/A'}
                                </Text>
                                <Text style={{ color: '#64748b', fontSize: 11 }}>
                                    {payment.payment_method?.toUpperCase()} • {new Date(payment.created_at).toLocaleDateString('pt-PT')}
                                </Text>
                            </View>
                            <Text style={{ color: '#22c55e', fontWeight: '600', fontSize: 14 }}>
                                {formatMZN(payment.amount)}
                            </Text>
                        </View>
                    ))
                )}
            </View>
        </ScrollView>
    );
}
