import { useEffect, useState, useCallback, useRef } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';

export interface NetworkStatus {
    isOnline: boolean;
    isConnecting: boolean;
    type: string | null;
}

/**
 * Hook para monitorar estado da rede
 */
export function useNetworkStatus() {
    const [status, setStatus] = useState<NetworkStatus>({
        isOnline: true,
        isConnecting: false,
        type: null,
    });
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        // Verificar estado inicial
        NetInfo.fetch().then((state: NetInfoState) => {
            setStatus({
                isOnline: state.isConnected ?? false,
                isConnecting: false,
                type: state.type,
            });
        });

        // Listener para mudanças
        const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
            // Debounce para evitar mudanças rápidas
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }

            debounceRef.current = setTimeout(() => {
                setStatus({
                    isOnline: state.isConnected ?? false,
                    isConnecting: false,
                    type: state.type,
                });
            }, 500);
        });

        return () => {
            unsubscribe();
            if (debounceRef.current) {
                clearTimeout(debounceRef.current);
            }
        };
    }, []);

    return status;
}

/**
 * Verificar se está online (one-shot)
 */
export async function checkIsOnline(): Promise<boolean> {
    const state = await NetInfo.fetch();
    return state.isConnected ?? false;
}
