import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { useNetworkStatus, checkIsOnline } from './network';
import { getSyncQueue, removeFromSyncQueue, incrementRetryCount, SyncOperation, getPendingCount } from './syncQueue';
import { setLastSyncTime, getLastSyncTime } from './storage';
import { supabase } from './supabase';

interface OfflineContextType {
    isOnline: boolean;
    isConnecting: boolean;
    isSyncing: boolean;
    pendingOperations: number;
    lastSyncTime: Date | null;
    syncNow: () => Promise<void>;
}

const OfflineContext = createContext<OfflineContextType | undefined>(undefined);

export function OfflineProvider({ children }: { children: React.ReactNode }) {
    const { isOnline, isConnecting } = useNetworkStatus();
    const [isSyncing, setIsSyncing] = useState(false);
    const [pendingOperations, setPendingOperations] = useState(0);
    const [lastSyncTime, setLastSyncTimeState] = useState<Date | null>(null);
    const syncingRef = useRef(false);
    const wasOfflineRef = useRef(false);

    // Carregar estado inicial
    useEffect(() => {
        (async () => {
            const count = await getPendingCount();
            setPendingOperations(count);
            const lastSync = await getLastSyncTime();
            setLastSyncTimeState(lastSync);
        })();
    }, []);

    // Processar uma operação
    const processOperation = async (operation: SyncOperation): Promise<boolean> => {
        try {
            const { type, table, data } = operation;

            console.log('[offline] Processing operation:', { type, table, dataKeys: Object.keys(data) });

            // Verificar se organization_id existe
            if (!data.organization_id) {
                console.error('[offline] Missing organization_id in data:', data);
                return false; // Não tentar sync sem organization_id
            }

            switch (type) {
                case 'CREATE': {
                    // Remover id e created_at - Supabase gera automaticamente
                    const { id, created_at, ...insertData } = data;
                    console.log('[offline] CREATE:', table, insertData);
                    const { error } = await supabase.from(table).insert(insertData);
                    if (error) {
                        console.error('[offline] CREATE error:', error.code, error.message, error.details);
                        throw error;
                    }
                    console.log('[offline] CREATE success');
                    break;
                }
                case 'UPDATE': {
                    const { id, ...updateData } = data;
                    console.log('[offline] UPDATE:', table, id, updateData);
                    const { error } = await supabase.from(table).update(updateData).eq('id', id);
                    if (error) {
                        console.error('[offline] UPDATE error:', error.code, error.message, error.details);
                        throw error;
                    }
                    console.log('[offline] UPDATE success');
                    break;
                }
                case 'DELETE': {
                    console.log('[offline] DELETE:', table, data.id);
                    const { error } = await supabase.from(table).delete().eq('id', data.id);
                    if (error) {
                        console.error('[offline] DELETE error:', error.code, error.message, error.details);
                        throw error;
                    }
                    console.log('[offline] DELETE success');
                    break;
                }
            }

            return true;
        } catch (error: any) {
            console.error('[offline] Operation failed:', {
                code: error?.code,
                message: error?.message,
                details: error?.details,
                hint: error?.hint,
            });
            return false;
        }
    };

    // Sincronizar todas as operações pendentes
    const syncNow = useCallback(async () => {
        if (syncingRef.current) {
            console.log('[offline] Sync already in progress, skipping');
            return;
        }

        const online = await checkIsOnline();
        console.log('[offline] syncNow called, online:', online);

        if (!online) {
            console.log('[offline] Not online, skipping sync');
            return;
        }

        syncingRef.current = true;
        setIsSyncing(true);

        try {
            const queue = await getSyncQueue();
            console.log('[offline] Sync queue has', queue.length, 'operations');

            for (const operation of queue) {
                console.log('[offline] Processing:', operation.id, operation.type, operation.table);
                const success = await processOperation(operation);

                if (success) {
                    console.log('[offline] Operation successful, removing from queue');
                    await removeFromSyncQueue(operation.id);
                } else {
                    console.log('[offline] Operation failed, incrementing retry count');
                    await incrementRetryCount(operation.id);
                }
            }

            await setLastSyncTime();
            const lastSync = await getLastSyncTime();
            setLastSyncTimeState(lastSync);

            const count = await getPendingCount();
            setPendingOperations(count);
            console.log('[offline] Sync complete, remaining operations:', count);
        } catch (error) {
            console.error('[offline] Sync error:', error);
        } finally {
            syncingRef.current = false;
            setIsSyncing(false);
        }
    }, []);

    // Sincronizar automaticamente quando volta online
    useEffect(() => {
        if (!isOnline) {
            wasOfflineRef.current = true;
        } else if (wasOfflineRef.current) {
            // Acabou de voltar online
            wasOfflineRef.current = false;
            syncNow();
        }
    }, [isOnline, syncNow]);

    // Atualizar contador de pendentes periodicamente
    useEffect(() => {
        const interval = setInterval(async () => {
            const count = await getPendingCount();
            setPendingOperations(count);
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    return (
        <OfflineContext.Provider
            value={{
                isOnline,
                isConnecting,
                isSyncing,
                pendingOperations,
                lastSyncTime,
                syncNow,
            }}
        >
            {children}
        </OfflineContext.Provider>
    );
}

export function useOffline() {
    const context = useContext(OfflineContext);
    if (context === undefined) {
        throw new Error('useOffline must be used within an OfflineProvider');
    }
    return context;
}
