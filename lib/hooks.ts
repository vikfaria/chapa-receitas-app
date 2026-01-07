import { useEffect, useState, useCallback } from 'react';
import { supabase, Vehicle, Driver, Contract, Route } from './supabase';
import { useAuth } from './auth';
import { saveToStorage, loadFromStorage, STORAGE_KEYS } from './storage';
import { checkIsOnline } from './network';
import { addToSyncQueue } from './syncQueue';

// Hook para obter a organização do utilizador
export function useOrganization() {
    const { user } = useAuth();
    const [organizationId, setOrganizationId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) {
            setOrganizationId(null);
            setLoading(false);
            return;
        }

        const fetchOrganization = async () => {
            // Primeiro, tenta encontrar uma organização onde o user é membro
            const { data, error } = await supabase
                .from('organization_members')
                .select('organization_id')
                .eq('user_id', user.id)
                .single();

            if (data) {
                setOrganizationId(data.organization_id);
                // Salvar no cache
                await saveToStorage(STORAGE_KEYS.ORGANIZATION_ID, data.organization_id);
            } else {
                // Fallback to user_id if no organization found
                setOrganizationId(user.id);
            }
            setLoading(false);
        };

        fetchOrganization();
    }, [user]);

    return { organizationId, loading };
}

// Hook para viaturas
export function useVehicles() {
    const { organizationId } = useOrganization();
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchVehicles = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

        // Carregar do cache primeiro
        const { data: cached } = await loadFromStorage<Vehicle[]>(STORAGE_KEYS.VEHICLES);
        if (cached && cached.length > 0) {
            setVehicles(cached);
        }

        // Verificar se está online
        const online = await checkIsOnline();
        if (!online) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('vehicles')
            .select('*')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false });

        if (error) {
            setError(error.message);
        } else {
            setVehicles(data || []);
            // Salvar no cache
            await saveToStorage(STORAGE_KEYS.VEHICLES, data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchVehicles();
    }, [fetchVehicles]);

    const addVehicle = async (vehicle: Omit<Vehicle, 'id' | 'created_at' | 'organization_id'>) => {
        if (!organizationId) return { error: 'No organization' };

        const insertData = { ...vehicle, organization_id: organizationId };

        try {
            const online = await checkIsOnline();

            if (!online) {
                // Modo offline: criar viatura local e adicionar à fila de sync

                const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const localVehicle = {
                    ...insertData,
                    id: tempId,
                    created_at: new Date().toISOString(),
                } as Vehicle;

                // Adicionar à fila de sync
                await addToSyncQueue('CREATE', 'vehicles', insertData);

                // Adicionar localmente
                setVehicles(prev => [localVehicle, ...prev]);

                // Atualizar cache
                await saveToStorage(STORAGE_KEYS.VEHICLES, [localVehicle, ...vehicles]);

                return { data: localVehicle, error: null };
            }

            const { data, error } = await supabase
                .from('vehicles')
                .insert(insertData)
                .select()
                .single();

            if (!error && data) {
                setVehicles(prev => [data, ...prev]);
                await saveToStorage(STORAGE_KEYS.VEHICLES, [data, ...vehicles]);
            }
            return { data, error };
        } catch (err: any) {
            console.error('[vehicles] Add error:', err);
            return { error: err.message || 'Erro ao adicionar viatura' };
        }
    };

    const updateVehicle = async (id: string, updates: Partial<Vehicle>) => {
        try {
            const online = await checkIsOnline();

            if (!online) {
                // Modo offline: atualizar localmente e adicionar à fila de sync


                // Atualizar localmente
                setVehicles(prev => prev.map(v => v.id === id ? { ...v, ...updates } : v));

                // Atualizar cache
                const updatedVehicles = vehicles.map(v => v.id === id ? { ...v, ...updates } : v);
                await saveToStorage(STORAGE_KEYS.VEHICLES, updatedVehicles);

                // Adicionar à fila de sync (apenas se não for ID temporário)
                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('UPDATE', 'vehicles', { id, ...updates, organization_id: organizationId });
                }

                return { data: { id, ...updates }, error: null };
            }

            const { data, error } = await supabase
                .from('vehicles')
                .update(updates)
                .eq('id', id)
                .select()
                .single();

            if (!error && data) {
                setVehicles(prev => prev.map(v => v.id === id ? data : v));
            }
            return { data, error };
        } catch (err: any) {
            console.error('[vehicles] Update error:', err);
            return { error: err.message || 'Erro ao atualizar viatura' };
        }
    };

    const deleteVehicle = async (id: string) => {
        try {
            const online = await checkIsOnline();

            if (!online) {
                // Modo offline: remover localmente e adicionar à fila de sync


                // Remover localmente
                setVehicles(prev => prev.filter(v => v.id !== id));

                // Atualizar cache
                const updatedVehicles = vehicles.filter(v => v.id !== id);
                await saveToStorage(STORAGE_KEYS.VEHICLES, updatedVehicles);

                // Adicionar à fila de sync (apenas se não for ID temporário)
                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('DELETE', 'vehicles', { id, organization_id: organizationId });
                }

                return { error: null };
            }

            const { error } = await supabase
                .from('vehicles')
                .delete()
                .eq('id', id);

            if (!error) {
                setVehicles(prev => prev.filter(v => v.id !== id));
            }
            return { error };
        } catch (err: any) {
            console.error('[vehicles] Delete error:', err);
            return { error: err.message || 'Erro ao eliminar viatura' };
        }
    };

    return { vehicles, loading, error, fetchVehicles, addVehicle, updateVehicle, deleteVehicle };
}

// Hook para motoristas
export function useDrivers() {
    const { organizationId } = useOrganization();
    const [drivers, setDrivers] = useState<Driver[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchDrivers = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

        // Carregar do cache primeiro
        const { data: cached } = await loadFromStorage<Driver[]>(STORAGE_KEYS.DRIVERS);
        if (cached && cached.length > 0) {
            setDrivers(cached);
        }

        // Verificar se está online
        const online = await checkIsOnline();
        if (!online) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('drivers')
            .select('*')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false });

        if (error) {
            setError(error.message);
        } else {
            setDrivers(data || []);
            await saveToStorage(STORAGE_KEYS.DRIVERS, data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchDrivers();
    }, [fetchDrivers]);

    const addDriver = async (driver: Omit<Driver, 'id' | 'created_at' | 'organization_id'>) => {
        if (!organizationId) return { error: 'No organization' };

        const insertData = { ...driver, organization_id: organizationId };

        try {
            const online = await checkIsOnline();

            if (!online) {

                const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const localDriver = {
                    ...insertData,
                    id: tempId,
                    created_at: new Date().toISOString(),
                } as Driver;

                await addToSyncQueue('CREATE', 'drivers', insertData);
                setDrivers(prev => [localDriver, ...prev]);
                await saveToStorage(STORAGE_KEYS.DRIVERS, [localDriver, ...drivers]);

                return { data: localDriver, error: null };
            }

            const { data, error } = await supabase
                .from('drivers')
                .insert(insertData)
                .select()
                .single();

            if (!error && data) {
                setDrivers(prev => [data, ...prev]);
                await saveToStorage(STORAGE_KEYS.DRIVERS, [data, ...drivers]);
            }
            return { data, error };
        } catch (err: any) {
            console.error('[drivers] Add error:', err);
            return { error: err.message || 'Erro ao adicionar motorista' };
        }
    };

    const updateDriver = async (id: string, updates: Partial<Driver>) => {
        try {
            const online = await checkIsOnline();

            if (!online) {

                setDrivers(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
                const updatedDrivers = drivers.map(d => d.id === id ? { ...d, ...updates } : d);
                await saveToStorage(STORAGE_KEYS.DRIVERS, updatedDrivers);

                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('UPDATE', 'drivers', { id, ...updates, organization_id: organizationId });
                }
                return { data: { id, ...updates }, error: null };
            }

            const { data, error } = await supabase
                .from('drivers')
                .update(updates)
                .eq('id', id)
                .select()
                .single();

            if (!error && data) {
                setDrivers(prev => prev.map(d => d.id === id ? data : d));
            }
            return { data, error };
        } catch (err: any) {
            console.error('[drivers] Update error:', err);
            return { error: err.message || 'Erro ao atualizar motorista' };
        }
    };

    const deleteDriver = async (id: string) => {
        try {
            const online = await checkIsOnline();

            if (!online) {

                setDrivers(prev => prev.filter(d => d.id !== id));
                const updatedDrivers = drivers.filter(d => d.id !== id);
                await saveToStorage(STORAGE_KEYS.DRIVERS, updatedDrivers);

                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('DELETE', 'drivers', { id, organization_id: organizationId });
                }
                return { error: null };
            }

            const { error } = await supabase
                .from('drivers')
                .delete()
                .eq('id', id);

            if (!error) {
                setDrivers(prev => prev.filter(d => d.id !== id));
            }
            return { error };
        } catch (err: any) {
            console.error('[drivers] Delete error:', err);
            return { error: err.message || 'Erro ao eliminar motorista' };
        }
    };

    return { drivers, loading, error, fetchDrivers, addDriver, updateDriver, deleteDriver };
}

// Hook para contratos (acordos)
export function useContracts() {
    const { organizationId } = useOrganization();
    const [contracts, setContracts] = useState<(Contract & { vehicle?: Vehicle; driver?: Driver; route?: Route })[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchContracts = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

        // Carregar do cache primeiro
        const { data: cached } = await loadFromStorage<(Contract & { vehicle?: Vehicle; driver?: Driver; route?: Route })[]>(STORAGE_KEYS.CONTRACTS);
        if (cached && cached.length > 0) {
            setContracts(cached);
        }

        // Verificar se está online
        const online = await checkIsOnline();
        if (!online) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('contracts')
            .select(`
        *,
        vehicle:vehicles(*),
        driver:drivers(*),
        route:routes(*)
      `)
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false });

        if (error) {
            setError(error.message);
        } else {
            setContracts(data || []);
            await saveToStorage(STORAGE_KEYS.CONTRACTS, data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchContracts();
    }, [fetchContracts]);

    // Contratos activos do dia
    const getActiveContractsToday = () => {
        return contracts.filter(c => c.active);
    };

    const addContract = async (contract: Omit<Contract, 'id' | 'created_at' | 'organization_id'>) => {
        if (!organizationId) return { error: 'No organization' };

        const insertData = { ...contract, organization_id: organizationId };

        try {
            const online = await checkIsOnline();

            if (!online) {

                const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const localContract = {
                    ...insertData,
                    id: tempId,
                    created_at: new Date().toISOString(),
                } as Contract & { vehicle?: Vehicle; driver?: Driver; route?: Route };

                await addToSyncQueue('CREATE', 'contracts', insertData);
                setContracts(prev => [localContract, ...prev]);
                await saveToStorage(STORAGE_KEYS.CONTRACTS, [localContract, ...contracts]);

                return { data: localContract, error: null };
            }

            const { data, error } = await supabase
                .from('contracts')
                .insert(insertData)
                .select(`
            *,
            vehicle:vehicles(*),
            driver:drivers(*),
            route:routes(*)
          `)
                .single();

            if (!error && data) {
                setContracts(prev => [data, ...prev]);
                await saveToStorage(STORAGE_KEYS.CONTRACTS, [data, ...contracts]);
            }
            return { data, error };
        } catch (err: any) {
            console.error('[contracts] Add error:', err);
            return { error: err.message || 'Erro ao adicionar acordo' };
        }
    };

    const updateContract = async (id: string, updates: Partial<Omit<Contract, 'id' | 'created_at' | 'organization_id'>>) => {
        try {
            const online = await checkIsOnline();

            if (!online) {

                setContracts(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
                const updatedContracts = contracts.map(c => c.id === id ? { ...c, ...updates } : c);
                await saveToStorage(STORAGE_KEYS.CONTRACTS, updatedContracts);

                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('UPDATE', 'contracts', { id, ...updates, organization_id: organizationId });
                }
                return { data: { id, ...updates }, error: null };
            }

            const { data, error } = await supabase
                .from('contracts')
                .update(updates)
                .eq('id', id)
                .select(`
            *,
            vehicle:vehicles(*),
            driver:drivers(*),
            route:routes(*)
          `)
                .single();

            if (!error && data) {
                setContracts(prev => prev.map(c => c.id === id ? data : c));
            }
            return { data, error };
        } catch (err: any) {
            console.error('[contracts] Update error:', err);
            return { error: err.message || 'Erro ao atualizar acordo' };
        }
    };

    const deleteContract = async (id: string) => {
        try {
            const online = await checkIsOnline();

            if (!online) {

                setContracts(prev => prev.filter(c => c.id !== id));
                const updatedContracts = contracts.filter(c => c.id !== id);
                await saveToStorage(STORAGE_KEYS.CONTRACTS, updatedContracts);

                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('DELETE', 'contracts', { id, organization_id: organizationId });
                }
                return { error: null };
            }

            const { error } = await supabase
                .from('contracts')
                .delete()
                .eq('id', id);

            if (!error) {
                setContracts(prev => prev.filter(c => c.id !== id));
            }
            return { error };
        } catch (err: any) {
            console.error('[contracts] Delete error:', err);
            return { error: err.message || 'Erro ao eliminar acordo' };
        }
    };

    return { contracts, loading, error, fetchContracts, getActiveContractsToday, addContract, updateContract, deleteContract };
}

// Hook para rotas
export function useRoutes() {
    const { organizationId } = useOrganization();
    const [routes, setRoutes] = useState<Route[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchRoutes = useCallback(async () => {
        if (!organizationId) {
            setLoading(false);
            return;
        }

        setLoading(true);

        // Carregar do cache primeiro
        const { data: cached } = await loadFromStorage<Route[]>(STORAGE_KEYS.ROUTES);
        if (cached && cached.length > 0) {
            setRoutes(cached);
        }

        // Verificar se está online
        const online = await checkIsOnline();
        if (!online) {
            setLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('routes')
            .select('*')
            .eq('organization_id', organizationId)
            .order('created_at', { ascending: false });

        if (error) {
            if (__DEV__) {
                console.error('[useRoutes] Fetch error:', error);
            }
            setError(error.message);
        } else {
            setRoutes(data || []);
            await saveToStorage(STORAGE_KEYS.ROUTES, data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchRoutes();

        // Subscribe to realtime changes (only if online)
        if (!organizationId) return;

        const channel = supabase
            .channel('routes-changes')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'routes',
                filter: `organization_id=eq.${organizationId}`
            }, () => {
                fetchRoutes();
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [organizationId, fetchRoutes]);

    const addRoute = async (route: Omit<Route, 'id' | 'created_at' | 'organization_id'>) => {
        if (!organizationId) return { error: 'No organization' };

        const insertData = { ...route, organization_id: organizationId };

        try {
            const online = await checkIsOnline();

            if (!online) {

                const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                const localRoute = {
                    ...insertData,
                    id: tempId,
                    created_at: new Date().toISOString(),
                } as Route;

                await addToSyncQueue('CREATE', 'routes', insertData);
                setRoutes(prev => [localRoute, ...prev]);
                await saveToStorage(STORAGE_KEYS.ROUTES, [localRoute, ...routes]);

                return { data: localRoute, error: null };
            }

            const { data, error } = await supabase
                .from('routes')
                .insert(insertData)
                .select()
                .single();

            if (!error && data) {
                setRoutes(prev => [data, ...prev]);
                await saveToStorage(STORAGE_KEYS.ROUTES, [data, ...routes]);
            }
            return { data, error };
        } catch (err: any) {
            console.error('[routes] Add error:', err);
            return { error: err.message || 'Erro ao adicionar rota' };
        }
    };

    const updateRoute = async (id: string, updates: Partial<Omit<Route, 'id' | 'created_at' | 'organization_id'>>) => {
        try {
            const online = await checkIsOnline();

            if (!online) {

                setRoutes(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
                const updatedRoutes = routes.map(r => r.id === id ? { ...r, ...updates } : r);
                await saveToStorage(STORAGE_KEYS.ROUTES, updatedRoutes);

                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('UPDATE', 'routes', { id, ...updates, organization_id: organizationId });
                }
                return { data: { id, ...updates }, error: null };
            }

            const { data, error } = await supabase
                .from('routes')
                .update(updates)
                .eq('id', id)
                .select()
                .single();

            if (!error && data) {
                setRoutes(prev => prev.map(r => r.id === id ? data : r));
            }
            return { data, error };
        } catch (err: any) {
            console.error('[routes] Update error:', err);
            return { error: err.message || 'Erro ao atualizar rota' };
        }
    };

    const deleteRoute = async (id: string) => {
        try {
            const online = await checkIsOnline();

            if (!online) {

                setRoutes(prev => prev.filter(r => r.id !== id));
                const updatedRoutes = routes.filter(r => r.id !== id);
                await saveToStorage(STORAGE_KEYS.ROUTES, updatedRoutes);

                if (!id.startsWith('temp_')) {
                    await addToSyncQueue('DELETE', 'routes', { id, organization_id: organizationId });
                }
                return { error: null };
            }

            const { error } = await supabase
                .from('routes')
                .delete()
                .eq('id', id);

            if (!error) {
                setRoutes(prev => prev.filter(r => r.id !== id));
            }
            return { error };
        } catch (err: any) {
            console.error('[routes] Delete error:', err);
            return { error: err.message || 'Erro ao eliminar rota' };
        }
    };

    const getActiveRoutes = () => {
        return routes.filter(r => r.active);
    };

    return { routes, loading, error, fetchRoutes, addRoute, updateRoute, deleteRoute, getActiveRoutes };
}
