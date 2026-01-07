import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';

// Interface alinhada com schema real da BD:
// CREATE TABLE public.fixed_costs (
//   id, organization_id, vehicle_id, cost_type, amount, date, notes, created_by, created_at
// )
interface FixedCost {
    id: string;
    organization_id: string;
    vehicle_id?: string;
    cost_type: string;  // ENUM: 'insurance', 'inspection', 'license', 'tax', 'salary', 'other'
    amount: number;
    date: string;
    notes?: string;
    created_by?: string;
    created_at: string;
    vehicle?: { plate: string };
}

// cost_type é um ENUM no Supabase: 'insurance', 'inspection', 'license', 'tax', 'salary', 'other'
const COST_TYPES = [
    { id: 'insurance', label: 'Seguro', icon: 'shield' },
    { id: 'inspection', label: 'Inspecção', icon: 'check-circle' },
    { id: 'license', label: 'Licença', icon: 'id-card' },
    { id: 'tax', label: 'Imposto', icon: 'bank' },
    { id: 'salary', label: 'Salário', icon: 'users' },
    { id: 'other', label: 'Outro', icon: 'ellipsis-h' },
];

export { COST_TYPES };

export function useFixedCosts() {
    const { organizationId } = useOrganization();
    const [costs, setCosts] = useState<FixedCost[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchCosts = useCallback(async () => {
        console.log('[fixed_costs] Fetching with orgId:', organizationId);
        if (!organizationId) {
            console.log('[fixed_costs] No organizationId, skipping fetch');
            return;
        }

        setLoading(true);
        const { data, error } = await supabase
            .from('fixed_costs')
            .select('*')
            .eq('organization_id', organizationId);

        console.log('[fixed_costs] Result:', { data, error });

        if (error) {
            console.error('[fixed_costs] Error:', error);
            setError(error.message);
        } else {
            setCosts(data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchCosts();
    }, [fetchCosts]);

    const addCost = async (cost: {
        vehicle_id?: string;
        cost_type: string;
        amount: number;
        notes?: string;
    }) => {
        if (!organizationId) return { error: 'No organization' };

        const { data, error } = await supabase
            .from('fixed_costs')
            .insert({
                organization_id: organizationId,
                cost_type: cost.cost_type,
                amount: cost.amount,
                vehicle_id: cost.vehicle_id || null,
                notes: cost.notes || null,
                date: new Date().toISOString().split('T')[0],
            })
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .single();

        if (!error && data) {
            setCosts(prev => [...prev, data]);
        }
        return { data, error };
    };

    const updateCost = async (id: string, updates: Partial<FixedCost>) => {
        const { data, error } = await supabase
            .from('fixed_costs')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (!error && data) {
            setCosts(prev => prev.map(c => c.id === id ? { ...c, ...data } : c));
        }
        return { data, error };
    };

    const deleteCost = async (id: string) => {
        const { error } = await supabase
            .from('fixed_costs')
            .delete()
            .eq('id', id);

        if (!error) {
            setCosts(prev => prev.filter(c => c.id !== id));
        }
        return { error };
    };

    // Calcular totais (custos são valores pontuais, não mensais recorrentes)
    const getTotals = () => {
        const total = costs.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);

        const byCostType = COST_TYPES.map((cat: { id: string; label: string; icon: string }) => ({
            ...cat,
            total: costs
                .filter((c: FixedCost) => c.cost_type === cat.id)
                .reduce((acc: number, c: FixedCost) => acc + (Number(c.amount) || 0), 0),
        })).filter((c: { total: number }) => c.total > 0);

        return { total, byCostType, count: costs.length };
    };

    return {
        costs,
        loading,
        error,
        fetchCosts,
        addCost,
        updateCost,
        deleteCost,
        getTotals,
        COST_TYPES,
    };
}

