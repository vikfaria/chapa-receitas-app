import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization, useContracts } from './hooks';

// Interface alinhada com schema real da BD:
// CREATE TABLE public.schedule_exceptions (
//   id, organization_id, contract_id, exception_date, exception_type, notes, created_by, created_at
// )
// Valores de exception_type encontrados nos dados: 'work', 'rest', 'settlement'
interface ScheduleException {
    id: string;
    organization_id: string;
    contract_id?: string;
    exception_date: string;  // Campo correcto da BD
    exception_type: string;  // 'work' | 'rest' | 'settlement'
    notes?: string;
    created_by?: string;
    created_at: string;
}

interface DaySchedule {
    date: string;
    entries: ScheduleException[];
    isToday: boolean;
    isWeekend: boolean;
}

export function useSchedules(month?: Date) {
    const { organizationId } = useOrganization();
    const { contracts } = useContracts();
    const [entries, setEntries] = useState<ScheduleException[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const currentMonth = month || new Date();
    const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    const fetchSchedules = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);
        console.log('[schedules] Fetching for org:', organizationId);
        const { data, error } = await supabase
            .from('schedule_exceptions')
            .select('*')
            .eq('organization_id', organizationId)
            .gte('exception_date', startOfMonth.toISOString().split('T')[0])
            .lte('exception_date', endOfMonth.toISOString().split('T')[0])
            .order('exception_date', { ascending: true });

        console.log('[schedules] Result:', data?.length || 0, 'registos');
        if (data && data.length > 0) {
            console.log('[schedules] Sample:', data[0]);
            console.log('[schedules] Types found:', [...new Set(data.map(d => d.exception_type))]);
        }

        if (error) {
            console.error('[schedules] Error:', error);
            setError(error.message);
        } else {
            setEntries(data || []);
        }
        setLoading(false);
    }, [organizationId, startOfMonth.toISOString(), endOfMonth.toISOString()]);

    useEffect(() => {
        fetchSchedules();
    }, [fetchSchedules]);

    const addEntry = async (entry: {
        contract_id?: string;
        exception_date: string;
        exception_type: string;
        notes?: string;
    }) => {
        if (!organizationId) return { error: 'No organization' };

        // Check if entry already exists for this date/contract
        const existing = entry.contract_id ? entries.find(
            e => e.exception_date === entry.exception_date && e.contract_id === entry.contract_id
        ) : null;

        if (existing) {
            // Update existing
            return updateEntry(existing.id, entry);
        }

        const { data, error } = await supabase
            .from('schedule_exceptions')
            .insert({
                ...entry,
                organization_id: organizationId,
            })
            .select()
            .single();

        if (!error && data) {
            setEntries(prev => [...prev, data]);
        }
        return { data, error };
    };

    const updateEntry = async (id: string, updates: Partial<ScheduleException>) => {
        const { data, error } = await supabase
            .from('schedule_exceptions')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (!error && data) {
            setEntries(prev => prev.map(e => e.id === id ? data : e));
        }
        return { data, error };
    };

    const deleteEntry = async (id: string) => {
        const { error } = await supabase
            .from('schedule_exceptions')
            .delete()
            .eq('id', id);

        if (!error) {
            setEntries(prev => prev.filter(e => e.id !== id));
        }
        return { error };
    };

    // Generate calendar days for the month
    const getCalendarDays = (): DaySchedule[] => {
        const days: DaySchedule[] = [];
        const today = new Date().toISOString().split('T')[0];

        for (let d = new Date(startOfMonth); d <= endOfMonth; d.setDate(d.getDate() + 1)) {
            const dateStr = d.toISOString().split('T')[0];
            const dayOfWeek = d.getDay();

            days.push({
                date: dateStr,
                entries: entries.filter(e => e.exception_date === dateStr),
                isToday: dateStr === today,
                isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
            });
        }

        return days;
    };

    // Get entries for a specific date
    const getEntriesForDate = (date: string) => {
        return entries.filter(e => e.exception_date === date);
    };

    return {
        entries,
        loading,
        error,
        fetchSchedules,
        addEntry,
        updateEntry,
        deleteEntry,
        getCalendarDays,
        getEntriesForDate,
        contracts,
    };
}

// Configuração de tipos de exceção (baseada nos valores reais na BD)
export const STATUS_CONFIG: { [key: string]: { color: string; label: string; icon: string } } = {
    work: { color: '#22c55e', label: 'Trabalho', icon: 'briefcase' },
    rest: { color: '#3b82f6', label: 'Folga', icon: 'sun-o' },
    settlement: { color: '#f97316', label: 'Acerto', icon: 'handshake-o' },
    holiday: { color: '#8b5cf6', label: 'Feriado', icon: 'calendar-o' },
    sick: { color: '#ef4444', label: 'Doente', icon: 'medkit' },
    other: { color: '#6b7280', label: 'Outro', icon: 'question-circle' },
};
