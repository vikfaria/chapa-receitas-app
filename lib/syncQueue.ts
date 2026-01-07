import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from './storage';

export type OperationType = 'CREATE' | 'UPDATE' | 'DELETE';

export interface SyncOperation {
    id: string;
    type: OperationType;
    table: string;
    data: Record<string, any>;
    createdAt: number;
    retryCount: number;
}

const MAX_RETRIES = 5;

/**
 * Gera ID único para operação
 */
function generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Obtém a fila de operações pendentes
 */
export async function getSyncQueue(): Promise<SyncOperation[]> {
    try {
        const json = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
        return json ? JSON.parse(json) : [];
    } catch {
        return [];
    }
}

/**
 * Salva a fila de operações
 */
async function saveSyncQueue(queue: SyncOperation[]): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(queue));
}

/**
 * Adiciona operação à fila
 */
export async function addToSyncQueue(
    type: OperationType,
    table: string,
    data: Record<string, any>
): Promise<SyncOperation> {
    const queue = await getSyncQueue();

    const operation: SyncOperation = {
        id: generateId(),
        type,
        table,
        data,
        createdAt: Date.now(),
        retryCount: 0,
    };

    // Para UPDATE/DELETE, verificar se já existe operação para mesmo item
    if ((type === 'UPDATE' || type === 'DELETE') && data.id) {
        const existingIndex = queue.findIndex(
            op => op.table === table && op.data.id === data.id
        );

        if (existingIndex !== -1) {
            if (type === 'DELETE') {
                // Se era CREATE local, apenas remover da fila
                if (queue[existingIndex].type === 'CREATE') {
                    queue.splice(existingIndex, 1);
                    await saveSyncQueue(queue);
                    return operation;
                }
                // Substituir por DELETE
                queue[existingIndex] = operation;
            } else {
                // Merge UPDATE
                queue[existingIndex].data = { ...queue[existingIndex].data, ...data };
                queue[existingIndex].createdAt = Date.now();
            }
            await saveSyncQueue(queue);
            return queue[existingIndex];
        }
    }

    queue.push(operation);
    await saveSyncQueue(queue);
    return operation;
}

/**
 * Remove operação da fila
 */
export async function removeFromSyncQueue(operationId: string): Promise<void> {
    const queue = await getSyncQueue();
    const filtered = queue.filter(op => op.id !== operationId);
    await saveSyncQueue(filtered);
}

/**
 * Incrementa retry count
 */
export async function incrementRetryCount(operationId: string): Promise<boolean> {
    const queue = await getSyncQueue();
    const index = queue.findIndex(op => op.id === operationId);

    if (index === -1) return false;

    queue[index].retryCount += 1;

    if (queue[index].retryCount >= MAX_RETRIES) {
        // Remove operações com muitos retries
        queue.splice(index, 1);
        await saveSyncQueue(queue);
        return false;
    }

    await saveSyncQueue(queue);
    return true;
}

/**
 * Limpa toda a fila
 */
export async function clearSyncQueue(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.SYNC_QUEUE);
}

/**
 * Obtém número de operações pendentes
 */
export async function getPendingCount(): Promise<number> {
    const queue = await getSyncQueue();
    return queue.length;
}
