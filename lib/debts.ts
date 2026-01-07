import { useEffect, useState, useCallback } from 'react';
import { supabase, Driver } from './supabase';
import { useOrganization, useDrivers } from './hooks';

interface Settlement {
    id: string;
    organization_id: string;
    driver_id: string;
    contract_id?: string;
    amount_paid: number;
    date: string;  // Campo correcto da BD (não settlement_date)
    notes?: string;
    created_by?: string;
    created_at: string;
}

interface DriverDebt {
    driver: Driver;
    totalExpected: number;      // Total que devia ter entregue
    totalDelivered: number;     // Total que realmente entregou
    totalSettlements: number;   // Total de acertos/pagamentos feitos
    balance: number;            // Saldo devedor (negativo = deve, positivo = crédito)
    lastDeliveryDate?: string;
    lastSettlementDate?: string;
}

// Hook para calcular dívidas dos motoristas
export function useDriverDebts() {
    const { organizationId } = useOrganization();
    const { drivers } = useDrivers();
    const [debts, setDebts] = useState<DriverDebt[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchDebts = useCallback(async () => {
        if (!organizationId || drivers.length === 0) {
            setLoading(false);
            return;
        }

        setLoading(true);
        try {
            // Buscar todas as entregas
            const { data: deliveries, error: delError } = await supabase
                .from('deliveries')
                .select('driver_id, expected_value, delivered_value, date')
                .eq('organization_id', organizationId);

            if (delError) throw delError;

            // Buscar todos os acertos/pagamentos
            const { data: settlements, error: setError } = await supabase
                .from('settlements')
                .select('driver_id, amount_paid, date')
                .eq('organization_id', organizationId);

            if (setError) throw setError;

            // Calcular saldo por motorista
            const driverDebts: DriverDebt[] = drivers.map(driver => {
                const driverDeliveries = deliveries?.filter(d => d.driver_id === driver.id) || [];
                const driverSettlements = settlements?.filter(s => s.driver_id === driver.id) || [];

                const totalExpected = driverDeliveries.reduce((acc, d) => acc + (Number(d.expected_value) || 0), 0);
                const totalDelivered = driverDeliveries.reduce((acc, d) => acc + (Number(d.delivered_value) || 0), 0);
                const totalSettlements = driverSettlements.reduce((acc, s) => acc + (Number(s.amount_paid) || 0), 0);

                const balance = (totalExpected - totalDelivered) - totalSettlements;

                const lastDelivery = driverDeliveries.sort((a, b) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime()
                )[0];

                const lastSettlement = driverSettlements.sort((a, b) =>
                    new Date(b.date).getTime() - new Date(a.date).getTime()
                )[0];

                return {
                    driver,
                    totalExpected,
                    totalDelivered,
                    totalSettlements,
                    balance,
                    lastDeliveryDate: lastDelivery?.date,
                    lastSettlementDate: lastSettlement?.date,
                };
            });

            driverDebts.sort((a, b) => b.balance - a.balance);
            setDebts(driverDebts);
        } catch (err: any) {
            if (__DEV__) {
                console.error('[debts] Error:', err);
            }
            setError(err.message);
        }
        setLoading(false);
    }, [organizationId, drivers]);

    useEffect(() => {
        fetchDebts();
    }, [fetchDebts]);

    // Totais gerais
    const totals = {
        totalDebt: debts.reduce((acc, d) => acc + Math.max(0, d.balance), 0),
        driversWithDebt: debts.filter(d => d.balance > 0).length,
    };

    return { debts, loading, error, fetchDebts, totals };
}

// Hook para gerir acertos/pagamentos
export function useSettlements() {
    const { organizationId } = useOrganization();
    const [settlements, setSettlements] = useState<Settlement[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchSettlements = useCallback(async (driverId?: string) => {
        if (!organizationId) return;

        setLoading(true);
        let query = supabase
            .from('settlements')
            .select('*')
            .eq('organization_id', organizationId)
            .order('date', { ascending: false });

        if (driverId) {
            query = query.eq('driver_id', driverId);
        }

        const { data, error } = await query;
        if (!error) {
            setSettlements(data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchSettlements();
    }, [fetchSettlements]);

    const addSettlement = async (settlement: {
        driver_id: string;
        amount_paid: number;
        date: string;  // Corrigido: 'date' em vez de 'settlement_date'
        contract_id?: string;
        notes?: string;
    }) => {
        if (!organizationId) return { error: 'No organization' };

        const { data, error } = await supabase
            .from('settlements')
            .insert({
                ...settlement,
                organization_id: organizationId,
            })
            .select()
            .single();

        if (!error && data) {
            setSettlements(prev => [data, ...prev]);
        }
        return { data, error };
    };

    return { settlements, loading, fetchSettlements, addSettlement };
}

