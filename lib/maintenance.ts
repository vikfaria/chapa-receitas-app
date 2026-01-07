import { useEffect, useState, useCallback } from 'react';
import { supabase, MaintenanceRecord, VehicleDocument } from './supabase';
import { useOrganization } from './hooks';

// Hook para manutenções
export function useMaintenance() {
    const { organizationId } = useOrganization();
    const [records, setRecords] = useState<(MaintenanceRecord & { vehicle?: { plate: string } })[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchRecords = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);
        const { data, error } = await supabase
            .from('maintenance_records')
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .eq('organization_id', organizationId)
            .order('date', { ascending: false });

        if (error) {
            setError(error.message);
        } else {
            setRecords(data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchRecords();
    }, [fetchRecords]);

    const addRecord = async (record: {
        vehicle_id: string;
        maintenance_type: 'preventive' | 'corrective';
        date: string;
        next_due_date?: string;
        description?: string;
        cost_parts?: number;
        cost_labor?: number;
        cost_total: number;
        workshop?: string;
        downtime_days?: number;
        notes?: string;
    }) => {
        if (!organizationId) return { error: 'No organization' };

        const { data, error } = await supabase
            .from('maintenance_records')
            .insert({
                ...record,
                organization_id: organizationId,
            })
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .single();

        if (!error && data) {
            setRecords(prev => [data, ...prev]);
        }
        return { data, error };
    };

    const getAlerts = () => {
        const today = new Date();
        return records
            .filter(r => r.next_due_date)
            .map(r => {
                const nextDate = new Date(r.next_due_date!);
                const daysUntil = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                let status: 'overdue' | 'urgent' | 'soon' | 'ok' = 'ok';

                if (daysUntil < 0) status = 'overdue';
                else if (daysUntil <= 3) status = 'urgent';
                else if (daysUntil <= 7) status = 'soon';

                return { ...r, daysUntil, status };
            })
            .filter(r => r.status !== 'ok')
            .sort((a, b) => a.daysUntil - b.daysUntil);
    };

    const updateRecord = async (id: string, updates: Partial<MaintenanceRecord>) => {
        const { data, error } = await supabase
            .from('maintenance_records')
            .update(updates)
            .eq('id', id)
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .single();

        if (!error && data) {
            setRecords(prev => prev.map(r => r.id === id ? data : r));
        }
        return { data, error };
    };

    const deleteRecord = async (id: string) => {
        const { error } = await supabase
            .from('maintenance_records')
            .delete()
            .eq('id', id);

        if (!error) {
            setRecords(prev => prev.filter(r => r.id !== id));
        }
        return { error };
    };

    return { records, loading, error, fetchRecords, addRecord, updateRecord, deleteRecord, getAlerts };
}

// Hook para documentos de viaturas
export function useDocuments() {
    const { organizationId } = useOrganization();
    const [documents, setDocuments] = useState<(VehicleDocument & { vehicle?: { plate: string } })[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchDocuments = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);
        const { data, error } = await supabase
            .from('vehicle_documents')
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .eq('organization_id', organizationId)
            .order('expiry_date', { ascending: true });

        if (error) {
            setError(error.message);
        } else {
            setDocuments(data || []);
        }
        setLoading(false);
    }, [organizationId]);

    useEffect(() => {
        fetchDocuments();
    }, [fetchDocuments]);

    const addDocument = async (doc: {
        vehicle_id: string;
        document_type: string;
        document_name: string;
        document_number?: string;
        issue_date?: string;
        expiry_date: string;
        issuing_entity?: string;
        cost?: number;
        notes?: string;
    }) => {
        if (!organizationId) return { error: 'No organization' };

        const { data, error } = await supabase
            .from('vehicle_documents')
            .insert({
                ...doc,
                organization_id: organizationId,
            })
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .single();

        if (!error && data) {
            setDocuments(prev => [...prev, data].sort((a, b) =>
                new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime()
            ));
        }
        return { data, error };
    };

    // Documentos com status de validade
    const getDocumentsWithStatus = () => {
        const today = new Date();
        return documents.map(doc => {
            const expiryDate = new Date(doc.expiry_date);
            const daysUntil = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

            let status: 'expired' | 'danger' | 'warning' | 'ok' = 'ok';
            if (daysUntil < 0) status = 'expired';
            else if (daysUntil <= 30) status = 'danger';
            else if (daysUntil <= 90) status = 'warning';

            return { ...doc, daysUntil, status };
        });
    };

    const getStats = () => {
        const docsWithStatus = getDocumentsWithStatus();
        return {
            expired: docsWithStatus.filter(d => d.status === 'expired').length,
            danger: docsWithStatus.filter(d => d.status === 'danger').length,
            warning: docsWithStatus.filter(d => d.status === 'warning').length,
            ok: docsWithStatus.filter(d => d.status === 'ok').length,
            total: docsWithStatus.length,
        };
    };

    const updateDocument = async (id: string, updates: Partial<VehicleDocument>) => {
        const { data, error } = await supabase
            .from('vehicle_documents')
            .update(updates)
            .eq('id', id)
            .select(`
        *,
        vehicle:vehicles(plate)
      `)
            .single();

        if (!error && data) {
            setDocuments(prev => prev.map(d => d.id === id ? data : d).sort((a, b) =>
                new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime()
            ));
        }
        return { data, error };
    };

    const deleteDocument = async (id: string) => {
        const { error } = await supabase
            .from('vehicle_documents')
            .delete()
            .eq('id', id);

        if (!error) {
            setDocuments(prev => prev.filter(d => d.id !== id));
        }
        return { error };
    };

    return { documents, loading, error, fetchDocuments, addDocument, updateDocument, deleteDocument, getDocumentsWithStatus, getStats };
}
