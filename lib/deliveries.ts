import { useEffect, useState, useCallback } from 'react';
import { supabase, Delivery } from './supabase';
import { useOrganization, useContracts } from './hooks';
import { saveToStorage, loadFromStorage, STORAGE_KEYS } from './storage';
import { addToSyncQueue } from './syncQueue';
import { checkIsOnline } from './network';

// Hook para entregas/receitas
export function useDeliveries(date?: string) {
    const { organizationId } = useOrganization();
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isOffline, setIsOffline] = useState(false);

    const today = date || new Date().toISOString().split('T')[0];

    // Carregar do cache primeiro
    const loadFromCache = useCallback(async () => {
        const cacheKey = `${STORAGE_KEYS.DELIVERIES}_${today}`;
        const { data: cached } = await loadFromStorage<Delivery[]>(cacheKey);
        if (cached && cached.length > 0) {
            setDeliveries(cached);
        }
    }, [today]);

    const fetchDeliveries = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

        // Primeiro, carregar do cache
        await loadFromCache();

        // Verificar se está online
        const online = await checkIsOnline();
        setIsOffline(!online);

        if (!online) {
            setLoading(false);
            return;
        }

        // Buscar do servidor
        const { data, error } = await supabase
            .from('deliveries')
            .select(`
        *,
        vehicle:vehicles(id, plate, model),
        driver:drivers(id, name)
      `)
            .eq('organization_id', organizationId)
            .eq('date', today)
            .order('created_at', { ascending: false });

        if (error) {
            setError(error.message);
        } else {
            setDeliveries(data || []);
            // Salvar no cache
            const cacheKey = `${STORAGE_KEYS.DELIVERIES}_${today}`;
            await saveToStorage(cacheKey, data || []);
        }
        setLoading(false);
    }, [organizationId, today, loadFromCache]);

    useEffect(() => {
        fetchDeliveries();
    }, [fetchDeliveries]);

    const addDelivery = async (delivery: {
        vehicle_id: string;
        driver_id: string;
        contract_id?: string;
        expected_value: number;
        delivered_value: number;
        status: 'full' | 'partial' | 'missed';
        notes?: string;
    }) => {
        if (!organizationId) {
            return { error: 'No organization' };
        }

        const insertData = {
            ...delivery,
            organization_id: organizationId,
            date: today,
        };

        // Verificar se está online
        const online = await checkIsOnline();

        if (!online) {
            // Modo offline: criar entrega local e adicionar à fila de sync
            const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            const localDelivery = {
                ...insertData,
                id: tempId,
                created_at: new Date().toISOString(),
                _isLocal: true, // Flag para identificar entregas locais
            } as Delivery & { _isLocal?: boolean };

            // Adicionar à fila de sync
            await addToSyncQueue('CREATE', 'deliveries', insertData);

            // Adicionar localmente
            setDeliveries(prev => [localDelivery, ...prev]);

            // Atualizar cache
            const cacheKey = `${STORAGE_KEYS.DELIVERIES}_${today}`;
            const { data: cached } = await loadFromStorage<Delivery[]>(cacheKey);
            await saveToStorage(cacheKey, [localDelivery, ...(cached || [])]);

            return { data: localDelivery, error: null };
        }

        // Modo online: inserir diretamente
        const { data, error } = await supabase
            .from('deliveries')
            .insert(insertData)
            .select(`
        *,
        vehicle:vehicles(id, plate, model),
        driver:drivers(id, name)
      `)
            .single();

        if (error && __DEV__) {
            console.error('[deliveries] Insert error:', error);
        }

        if (!error && data) {
            setDeliveries(prev => [data, ...prev]);
            // Atualizar cache
            const cacheKey = `${STORAGE_KEYS.DELIVERIES}_${today}`;
            const { data: cached } = await loadFromStorage<Delivery[]>(cacheKey);
            await saveToStorage(cacheKey, [data, ...(cached || [])]);
        }
        return { data, error };
    };

    const updateDelivery = async (id: string, updates: Partial<Delivery>) => {
        const { data, error } = await supabase
            .from('deliveries')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (!error && data) {
            setDeliveries(prev => prev.map(d => d.id === id ? { ...d, ...data } : d));
        }
        return { data, error };
    };

    // Calcular totais do dia
    const totals = {
        expected: deliveries.reduce((acc, d) => acc + (d.expected_value || 0), 0),
        delivered: deliveries.reduce((acc, d) => acc + (d.delivered_value || 0), 0),
        count: deliveries.length,
    };

    return { deliveries, loading, error, fetchDeliveries, addDelivery, updateDelivery, totals };
}

// Hook para obter contratos activos do dia com entregas já feitas
export function useTodayContracts() {
    const { contracts, loading: loadingContracts } = useContracts();
    const { deliveries, loading: loadingDeliveries, addDelivery, totals, fetchDeliveries } = useDeliveries();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!loadingContracts && !loadingDeliveries) {
            setLoading(false);
        }
    }, [loadingContracts, loadingDeliveries]);

    // Combinar contratos activos com entregas já feitas
    const activeContracts = contracts.filter(c => c.active);

    const contractsWithDeliveries = activeContracts.map(contract => {
        const delivery = deliveries.find(d =>
            d.vehicle_id === contract.vehicle_id &&
            d.driver_id === contract.driver_id
        );
        return {
            ...contract,
            hasDelivery: !!delivery,
            delivery,
        };
    });

    const pendingCount = contractsWithDeliveries.filter(c => !c.hasDelivery).length;
    const completedCount = contractsWithDeliveries.filter(c => c.hasDelivery).length;

    return {
        contracts: contractsWithDeliveries,
        loading,
        addDelivery,
        totals,
        pendingCount,
        completedCount,
        fetchDeliveries,
    };
}

// Hook para obter contratos com entregas para uma data específica
export function useContractsForDate(selectedDate: string) {
    const { contracts, loading: loadingContracts } = useContracts();
    const { deliveries, loading: loadingDeliveries, addDelivery, totals, fetchDeliveries } = useDeliveries(selectedDate);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!loadingContracts && !loadingDeliveries) {
            setLoading(false);
        }
    }, [loadingContracts, loadingDeliveries]);

    // Combinar contratos activos com entregas para a data seleccionada
    const activeContracts = contracts.filter(c => c.active);

    const contractsWithDeliveries = activeContracts.map(contract => {
        const delivery = deliveries.find(d =>
            d.vehicle_id === contract.vehicle_id &&
            d.driver_id === contract.driver_id
        );
        return {
            ...contract,
            hasDelivery: !!delivery,
            delivery,
        };
    });

    const pendingCount = contractsWithDeliveries.filter(c => !c.hasDelivery).length;
    const completedCount = contractsWithDeliveries.filter(c => c.hasDelivery).length;

    return {
        contracts: contractsWithDeliveries,
        loading,
        addDelivery,
        totals,
        pendingCount,
        completedCount,
        fetchDeliveries,
        selectedDate,
    };
}
