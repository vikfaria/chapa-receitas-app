import AsyncStorage from '@react-native-async-storage/async-storage';

// Storage keys
const STORAGE_PREFIX = '@chapa_';
const KEYS = {
    DELIVERIES: `${STORAGE_PREFIX}deliveries`,
    CONTRACTS: `${STORAGE_PREFIX}contracts`,
    VEHICLES: `${STORAGE_PREFIX}vehicles`,
    DRIVERS: `${STORAGE_PREFIX}drivers`,
    ROUTES: `${STORAGE_PREFIX}routes`,
    WALLET: `${STORAGE_PREFIX}wallet`,
    SCHEDULE_EVENTS: `${STORAGE_PREFIX}schedule_events`,
    SYNC_QUEUE: `${STORAGE_PREFIX}sync_queue`,
    LAST_SYNC: `${STORAGE_PREFIX}last_sync`,
    ORGANIZATION_ID: `${STORAGE_PREFIX}organization_id`,
};

export { KEYS as STORAGE_KEYS };

/**
 * Guarda dados no storage local
 */
export async function saveToStorage<T>(key: string, data: T): Promise<void> {
    try {
        const jsonValue = JSON.stringify({
            data,
            timestamp: Date.now(),
        });
        await AsyncStorage.setItem(key, jsonValue);
    } catch (error) {
        if (__DEV__) {
            console.error('[storage] Save error:', error);
        }
    }
}

/**
 * Lê dados do storage local
 */
export async function loadFromStorage<T>(key: string): Promise<{ data: T | null; timestamp: number | null }> {
    try {
        const jsonValue = await AsyncStorage.getItem(key);
        if (!jsonValue) {
            return { data: null, timestamp: null };
        }
        const parsed = JSON.parse(jsonValue);
        return {
            data: parsed.data as T,
            timestamp: parsed.timestamp,
        };
    } catch (error) {
        if (__DEV__) {
            console.error('[storage] Load error:', error);
        }
        return { data: null, timestamp: null };
    }
}

/**
 * Remove dados do storage
 */
export async function removeFromStorage(key: string): Promise<void> {
    try {
        await AsyncStorage.removeItem(key);
    } catch (error) {
        if (__DEV__) {
            console.error('[storage] Remove error:', error);
        }
    }
}

/**
 * Limpa todo o cache (exceto fila de sync)
 */
export async function clearCache(): Promise<void> {
    const keysToKeep = [KEYS.SYNC_QUEUE, KEYS.ORGANIZATION_ID];
    const allKeys = await AsyncStorage.getAllKeys();
    const keysToRemove = allKeys.filter(
        key => key.startsWith(STORAGE_PREFIX) && !keysToKeep.includes(key)
    );
    await AsyncStorage.multiRemove(keysToRemove);
}

/**
 * Obtém timestamp da última sincronização
 */
export async function getLastSyncTime(): Promise<Date | null> {
    const { data } = await loadFromStorage<number>(KEYS.LAST_SYNC);
    return data ? new Date(data) : null;
}

/**
 * Atualiza timestamp da última sincronização
 */
export async function setLastSyncTime(): Promise<void> {
    await saveToStorage(KEYS.LAST_SYNC, Date.now());
}
