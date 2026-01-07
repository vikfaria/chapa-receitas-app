import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useOffline } from '@/lib/offline';

export function OfflineBanner() {
    const { isOnline, isSyncing, pendingOperations, syncNow } = useOffline();
    const [visible, setVisible] = useState(false);
    const [slideAnim] = useState(new Animated.Value(-60));

    useEffect(() => {
        // Mostrar banner quando offline ou sincronizando
        const shouldShow = !isOnline || isSyncing || pendingOperations > 0;

        if (shouldShow && !visible) {
            setVisible(true);
            Animated.spring(slideAnim, {
                toValue: 0,
                useNativeDriver: true,
                tension: 50,
                friction: 8,
            }).start();
        } else if (!shouldShow && visible) {
            Animated.timing(slideAnim, {
                toValue: -60,
                duration: 200,
                useNativeDriver: true,
            }).start(() => setVisible(false));
        }
    }, [isOnline, isSyncing, pendingOperations, visible, slideAnim]);

    if (!visible) return null;

    const getStatusConfig = () => {
        if (!isOnline) {
            return {
                backgroundColor: '#fef2f2',
                borderColor: '#fecaca',
                iconColor: '#dc2626',
                textColor: '#991b1b',
                icon: 'wifi' as const,
                text: 'Sem conexão - Modo offline',
            };
        }

        if (isSyncing) {
            return {
                backgroundColor: '#fefce8',
                borderColor: '#fef08a',
                iconColor: '#ca8a04',
                textColor: '#854d0e',
                icon: 'refresh' as const,
                text: `Sincronizando ${pendingOperations} alteração${pendingOperations !== 1 ? 's' : ''}...`,
            };
        }

        if (pendingOperations > 0) {
            return {
                backgroundColor: '#f0fdf4',
                borderColor: '#bbf7d0',
                iconColor: '#16a34a',
                textColor: '#166534',
                icon: 'cloud-upload' as const,
                text: `${pendingOperations} alteração${pendingOperations !== 1 ? 's' : ''} pendente${pendingOperations !== 1 ? 's' : ''}`,
            };
        }

        return null;
    };

    const config = getStatusConfig();
    if (!config) return null;

    return (
        <Animated.View
            style={[
                styles.container,
                {
                    backgroundColor: config.backgroundColor,
                    borderColor: config.borderColor,
                    transform: [{ translateY: slideAnim }],
                },
            ]}
        >
            <View style={styles.content}>
                <FontAwesome
                    name={config.icon}
                    size={16}
                    color={config.iconColor}
                    style={{ marginRight: 8 }}
                />
                <Text style={[styles.text, { color: config.textColor }]}>
                    {config.text}
                </Text>
            </View>

            {isOnline && pendingOperations > 0 && !isSyncing && (
                <Pressable
                    onPress={syncNow}
                    style={({ pressed }) => [
                        styles.syncButton,
                        { opacity: pressed ? 0.7 : 1 },
                    ]}
                >
                    <FontAwesome name="refresh" size={14} color="#16a34a" />
                    <Text style={styles.syncText}>Sincronizar</Text>
                </Pressable>
            )}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderBottomWidth: 1,
    },
    content: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    text: {
        fontSize: 13,
        fontWeight: '500',
    },
    syncButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#dcfce7',
        borderRadius: 16,
    },
    syncText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#16a34a',
        marginLeft: 4,
    },
});
