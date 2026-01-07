import { Stack, useRouter, Redirect, usePathname } from 'expo-router';
import { View, Text, ActivityIndicator, Pressable, ScrollView, Dimensions, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import { useAdmin } from '@/lib/admin';
import { useAuth } from '@/lib/auth';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_TABLET = SCREEN_WIDTH >= 768;

const ADMIN_MENU = [
    { id: 'index', label: 'Dashboard', icon: 'dashboard', color: '#3b82f6' },
    { id: 'organizations', label: 'Organizações', icon: 'building', color: '#22c55e' },
    { id: 'users', label: 'Utilizadores', icon: 'users', color: '#8b5cf6' },
    { id: 'plans', label: 'Planos', icon: 'list-alt', color: '#f59e0b' },
    { id: 'payments', label: 'Pagamentos', icon: 'credit-card', color: '#10b981' },
    { id: 'logs', label: 'Logs', icon: 'history', color: '#6b7280' },
];

function MobileHeader({ title, onMenuPress }: { title: string; onMenuPress: () => void }) {
    const router = useRouter();

    return (
        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            paddingVertical: 12,
            backgroundColor: '#1e293b',
            borderBottomWidth: 1,
            borderBottomColor: '#334155',
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Pressable onPress={onMenuPress} style={{ padding: 8, marginRight: 8 }}>
                    <FontAwesome name="bars" size={20} color="#ffffff" />
                </Pressable>
                <Text style={{ fontSize: 18, fontWeight: '600', color: '#ffffff' }}>
                    {title}
                </Text>
            </View>
            <Pressable
                onPress={() => router.replace('/(tabs)')}
                style={{ padding: 8 }}
            >
                <FontAwesome name="home" size={20} color="#94a3b8" />
            </Pressable>
        </View>
    );
}

function Sidebar({ visible, onClose }: { visible?: boolean; onClose?: () => void }) {
    const router = useRouter();
    const { user } = useAuth();
    const { adminUser } = useAdmin();
    const pathname = usePathname();

    const handleNavigate = (id: string) => {
        router.push(`/(admin)/${id === 'index' ? '' : id}` as any);
        onClose?.();
    };

    const content = (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#1e293b' }}>
            {/* Logo/Header */}
            <View style={{
                padding: 20,
                borderBottomWidth: 1,
                borderBottomColor: '#334155',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
            }}>
                <View>
                    <Text style={{ fontSize: 20, fontWeight: '700', color: '#ffffff' }}>
                        🛡️ Super Admin
                    </Text>
                    <Text style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                        {adminUser?.role === 'super_admin' ? 'Super Administrador' : 'Administrador'}
                    </Text>
                </View>
                {!IS_TABLET && (
                    <Pressable onPress={onClose} style={{ padding: 8 }}>
                        <FontAwesome name="times" size={20} color="#94a3b8" />
                    </Pressable>
                )}
            </View>

            {/* Menu */}
            <ScrollView style={{ flex: 1, paddingVertical: 12 }}>
                {ADMIN_MENU.map((item) => {
                    const isActive = pathname === `/(admin)/${item.id}` ||
                        (item.id === 'index' && pathname === '/(admin)');

                    return (
                        <Pressable
                            key={item.id}
                            onPress={() => handleNavigate(item.id)}
                            style={({ pressed }) => ({
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingHorizontal: 20,
                                paddingVertical: 14,
                                backgroundColor: isActive ? '#334155' : pressed ? '#334155' : 'transparent',
                                marginHorizontal: 8,
                                borderRadius: 8,
                                marginBottom: 4,
                            })}
                        >
                            <View style={{
                                width: 40,
                                height: 40,
                                borderRadius: 10,
                                backgroundColor: isActive ? item.color : `${item.color}20`,
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginRight: 12,
                            }}>
                                <FontAwesome name={item.icon as any} size={18} color={isActive ? '#ffffff' : item.color} />
                            </View>
                            <Text style={{
                                fontSize: 15,
                                color: isActive ? '#ffffff' : '#e2e8f0',
                                fontWeight: isActive ? '600' : '500'
                            }}>
                                {item.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            {/* User info + Back button */}
            <View style={{
                padding: 16,
                borderTopWidth: 1,
                borderTopColor: '#334155',
            }}>
                <View style={{
                    backgroundColor: '#0f172a',
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 12,
                }}>
                    <Text style={{ fontSize: 13, color: '#ffffff', fontWeight: '500' }} numberOfLines={1}>
                        {user?.user_metadata?.name || 'Admin'}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#64748b', marginTop: 2 }} numberOfLines={1}>
                        {user?.email}
                    </Text>
                </View>
                <Pressable
                    onPress={() => router.replace('/(tabs)')}
                    style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: 12,
                        backgroundColor: pressed ? '#334155' : '#0f172a',
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: '#334155',
                    })}
                >
                    <FontAwesome name="arrow-left" size={14} color="#94a3b8" />
                    <Text style={{ color: '#94a3b8', marginLeft: 8, fontSize: 14, fontWeight: '500' }}>
                        Voltar à App
                    </Text>
                </Pressable>
            </View>
        </SafeAreaView>
    );

    // On tablet, render directly; on mobile, render as modal
    if (IS_TABLET) {
        return (
            <View style={{
                width: 280,
                backgroundColor: '#1e293b',
                borderRightWidth: 1,
                borderRightColor: '#334155',
            }}>
                {content}
            </View>
        );
    }

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={false}
            onRequestClose={onClose}
        >
            {content}
        </Modal>
    );
}

export default function AdminLayout() {
    const router = useRouter();
    const { user } = useAuth();
    const { isAdmin, loading } = useAdmin();
    const [menuVisible, setMenuVisible] = useState(false);
    const pathname = usePathname();

    // Get current page title
    const currentPage = ADMIN_MENU.find(m =>
        pathname === `/(admin)/${m.id}` || (m.id === 'index' && pathname === '/(admin)')
    );
    const pageTitle = currentPage?.label || 'Super Admin';

    // Loading state
    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={{ color: '#94a3b8', marginTop: 16 }}>Verificando acesso...</Text>
            </SafeAreaView>
        );
    }

    // Not admin - redirect to main app
    if (!isAdmin) {
        return <Redirect href="/(tabs)" />;
    }

    // Tablet layout with sidebar
    if (IS_TABLET) {
        return (
            <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#0f172a' }}>
                <Sidebar />
                <View style={{ flex: 1, backgroundColor: '#0f172a' }}>
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            contentStyle: { backgroundColor: '#0f172a' },
                        }}
                    />
                </View>
            </View>
        );
    }

    // Mobile layout with drawer
    return (
        <View style={{ flex: 1, backgroundColor: '#0f172a' }}>
            <SafeAreaView style={{ flex: 1 }} edges={['top']}>
                <MobileHeader
                    title={pageTitle}
                    onMenuPress={() => setMenuVisible(true)}
                />
                <View style={{ flex: 1 }}>
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            contentStyle: { backgroundColor: '#0f172a' },
                        }}
                    />
                </View>
            </SafeAreaView>
            <Sidebar visible={menuVisible} onClose={() => setMenuVisible(false)} />
        </View>
    );
}
