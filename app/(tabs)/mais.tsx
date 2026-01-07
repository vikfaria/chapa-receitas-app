import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useWallet } from '@/lib/wallet';
import { useDriverDebts } from '@/lib/debts';
import { useAdmin } from '@/lib/admin';

// Menu items para o ecrã "Mais"
const menuItems = [
    {
        id: 'calendario',
        label: 'Calendário',
        icon: 'calendar',
        color: '#3b82f6',
        description: 'Escalas e folgas dos motoristas'
    },
    {
        id: 'dividas',
        label: 'Dívidas',
        icon: 'exclamation-triangle',
        color: '#ef4444',
        description: 'Gerir dívidas dos motoristas'
    },
    {
        id: 'relatorios',
        label: 'Relatórios',
        icon: 'bar-chart',
        color: '#3b82f6',
        description: 'Análise de receitas e custos'
    },
    {
        id: 'custos',
        label: 'Custos Fixos',
        icon: 'money',
        color: '#6b7280',
        description: 'Seguros, licenças, impostos'
    },
    {
        id: 'carteira',
        label: 'Carteira',
        icon: 'credit-card',
        color: '#22c55e',
        description: 'Saldo e transacções'
    },
    {
        id: 'facturacao',
        label: 'Facturação',
        icon: 'file-text-o',
        color: '#8b5cf6',
        description: 'Plano e pagamentos'
    },
    {
        id: 'config',
        label: 'Configurações',
        icon: 'cog',
        color: '#6b7280',
        description: 'Notificações e preferências'
    },
];

function MenuItem({ item, onPress }: { item: typeof menuItems[0]; onPress?: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => ({
                backgroundColor: pressed ? '#f9fafb' : '#ffffff',
                borderRadius: 12,
                padding: 16,
                marginBottom: 8,
                flexDirection: 'row',
                alignItems: 'center',
            })}
        >
            <View style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: `${item.color}15`,
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
            }}>
                <FontAwesome name={item.icon as any} size={20} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                    {item.label}
                </Text>
                <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>
                    {item.description}
                </Text>
            </View>
            <FontAwesome name="chevron-right" size={14} color="#d1d5db" />
        </Pressable>
    );
}

// Helper para formatar valores grandes
function formatShortMZN(valor: number): string {
    if (valor >= 1000000) {
        return (valor / 1000000).toFixed(1) + 'M';
    } else if (valor >= 1000) {
        return (valor / 1000).toFixed(0) + 'K';
    }
    return valor.toString();
}

export default function MaisScreen() {
    const router = useRouter();
    const { signOut, user } = useAuth();
    const { balance, monthlyIncome, monthlyExpense } = useWallet();
    const { debts } = useDriverDebts();
    const { isAdmin } = useAdmin();

    // Calcular total de dívidas
    const totalDebt = debts
        .filter(d => d.balance > 0)
        .reduce((acc, d) => acc + d.balance, 0);

    // Calcular eficiência (receita vs receita esperada, ou receita vs despesas)
    const efficiency = monthlyIncome > 0
        ? Math.min(100, Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 100))
        : 0;

    const handleLogout = async () => {
        await signOut();
    };

    const handleMenuPress = (id: string) => {
        switch (id) {
            case 'calendario':
                router.push('/(stack)/calendario');
                break;
            case 'dividas':
                router.push('/(stack)/dividas');
                break;
            case 'relatorios':
                router.push('/(stack)/relatorios');
                break;
            case 'custos':
                router.push('/(stack)/custos');
                break;
            case 'carteira':
                router.push('/(stack)/carteira');
                break;
            case 'config':
                router.push('/(stack)/config');
                break;
            case 'facturacao':
                router.push('/(stack)/facturacao');
                break;
            case 'admin':
                router.push('/(admin)');
                break;
            default:
                break;
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {/* Perfil rápido */}
                <View style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 16,
                    padding: 20,
                    marginBottom: 24,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 8,
                    elevation: 2,
                }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                        <View style={{
                            width: 56,
                            height: 56,
                            borderRadius: 28,
                            backgroundColor: '#22c55e',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 16,
                        }}>
                            <Text style={{ fontSize: 24, fontWeight: '700', color: '#ffffff' }}>
                                {user?.user_metadata?.name?.substring(0, 2).toUpperCase() || 'CR'}
                            </Text>
                        </View>
                        <View>
                            <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>
                                {user?.user_metadata?.name || 'Chapa & Receitas'}
                            </Text>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {user?.email || 'Plano Pro • 4 viaturas'}
                            </Text>
                        </View>
                    </View>

                    <View style={{
                        borderTopWidth: 1,
                        borderTopColor: '#f3f4f6',
                        paddingTop: 16,
                        flexDirection: 'row',
                        justifyContent: 'space-around',
                    }}>
                        <View style={{ alignItems: 'center' }}>
                            <Text style={{ fontSize: 20, fontWeight: '700', color: balance >= 0 ? '#22c55e' : '#ef4444' }}>
                                {formatShortMZN(Math.abs(balance))}
                            </Text>
                            <Text style={{ fontSize: 12, color: '#6b7280' }}>Saldo</Text>
                        </View>
                        <View style={{ width: 1, backgroundColor: '#f3f4f6' }} />
                        <View style={{ alignItems: 'center' }}>
                            <Text style={{ fontSize: 20, fontWeight: '700', color: totalDebt > 0 ? '#ef4444' : '#22c55e' }}>
                                {totalDebt > 0 ? formatShortMZN(totalDebt) : '0'}
                            </Text>
                            <Text style={{ fontSize: 12, color: '#6b7280' }}>Dívidas</Text>
                        </View>
                        <View style={{ width: 1, backgroundColor: '#f3f4f6' }} />
                        <View style={{ alignItems: 'center' }}>
                            <Text style={{ fontSize: 20, fontWeight: '700', color: efficiency >= 80 ? '#22c55e' : efficiency >= 50 ? '#eab308' : '#ef4444' }}>
                                {efficiency}%
                            </Text>
                            <Text style={{ fontSize: 12, color: '#6b7280' }}>Eficiência</Text>
                        </View>
                    </View>
                </View>

                {/* Menu items */}
                <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 12, fontWeight: '500' }}>
                    OPÇÕES
                </Text>

                <View style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 12,
                    overflow: 'hidden',
                }}>
                    {/* Admin Panel Link - only for admins */}
                    {isAdmin && (
                        <>
                            <Pressable
                                onPress={() => handleMenuPress('admin')}
                                style={({ pressed }) => ({
                                    backgroundColor: pressed ? '#1e293b' : '#0f172a',
                                    borderRadius: 12,
                                    padding: 16,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    marginBottom: 8,
                                })}
                            >
                                <View style={{
                                    width: 44,
                                    height: 44,
                                    borderRadius: 22,
                                    backgroundColor: '#3b82f620',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    marginRight: 16,
                                }}>
                                    <FontAwesome name="shield" size={20} color="#3b82f6" />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#ffffff' }}>
                                        Super Admin
                                    </Text>
                                    <Text style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
                                        Gerir organizações e pagamentos
                                    </Text>
                                </View>
                                <FontAwesome name="chevron-right" size={14} color="#64748b" />
                            </Pressable>
                        </>
                    )}

                    {menuItems.map((item, index) => (
                        <View key={item.id}>
                            <MenuItem item={item} onPress={() => handleMenuPress(item.id)} />
                            {index < menuItems.length - 1 && (
                                <View style={{ height: 1, backgroundColor: '#f3f4f6', marginLeft: 76 }} />
                            )}
                        </View>
                    ))}
                </View>

                {/* Logout */}
                <Pressable
                    onPress={handleLogout}
                    style={({ pressed }) => ({
                        marginTop: 24,
                        padding: 16,
                        alignItems: 'center',
                        opacity: pressed ? 0.7 : 1,
                    })}
                >
                    <Text style={{ color: '#ef4444', fontSize: 16, fontWeight: '500' }}>
                        Terminar Sessão
                    </Text>
                </Pressable>
            </ScrollView>
        </SafeAreaView>
    );
}
