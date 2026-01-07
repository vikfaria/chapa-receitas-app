import { useEffect, useState, useCallback } from 'react';
import { supabase } from './supabase';
import { useOrganization } from './hooks';

interface DailySummary {
    date: string;
    expected: number;
    delivered: number;
    count: number;
}

interface DriverPerformance {
    driver_id: string;
    driver_name: string;
    total_expected: number;
    total_delivered: number;
    delivery_count: number;
    efficiency: number;
}

interface VehiclePerformance {
    vehicle_id: string;
    plate: string;
    total_delivered: number;
    delivery_count: number;
    maintenance_cost: number;
}

interface ReportData {
    period: { start: string; end: string };
    summary: {
        total_expected: number;
        total_delivered: number;
        total_deliveries: number;
        efficiency: number;
        total_maintenance: number;
        total_debts: number;
    };
    daily: DailySummary[];
    drivers: DriverPerformance[];
    vehicles: VehiclePerformance[];
}

export function useReports() {
    const { organizationId } = useOrganization();
    const [data, setData] = useState<ReportData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchReport = useCallback(async (startDate: string, endDate: string) => {
        if (!organizationId) return;

        setLoading(true);
        setError(null);

        try {
            // Buscar entregas do período
            const { data: deliveries, error: delError } = await supabase
                .from('deliveries')
                .select(`
          id, date, expected_value, delivered_value, status,
          driver:drivers(id, name),
          vehicle:vehicles(id, plate)
        `)
                .eq('organization_id', organizationId)
                .gte('date', startDate)
                .lte('date', endDate)
                .order('date', { ascending: true });

            if (delError) throw delError;

            // Buscar manutenções do período
            const { data: maintenance, error: maintError } = await supabase
                .from('maintenance_records')
                .select('cost_total, vehicle_id')
                .eq('organization_id', organizationId)
                .gte('date', startDate)
                .lte('date', endDate);

            if (maintError) throw maintError;

            // Calcular totais
            const totalExpected = deliveries?.reduce((acc, d) => acc + (d.expected_value || 0), 0) || 0;
            const totalDelivered = deliveries?.reduce((acc, d) => acc + (d.delivered_value || 0), 0) || 0;
            const totalMaintenance = maintenance?.reduce((acc, m) => acc + (m.cost_total || 0), 0) || 0;

            // Agrupar por dia
            const dailyMap = new Map<string, DailySummary>();
            deliveries?.forEach(d => {
                const existing = dailyMap.get(d.date) || { date: d.date, expected: 0, delivered: 0, count: 0 };
                existing.expected += d.expected_value || 0;
                existing.delivered += d.delivered_value || 0;
                existing.count += 1;
                dailyMap.set(d.date, existing);
            });

            // Agrupar por motorista
            const driverMap = new Map<string, DriverPerformance>();
            deliveries?.forEach(d => {
                if (!d.driver) return;
                const driverId = (d.driver as any).id;
                const driverName = (d.driver as any).name;
                const existing = driverMap.get(driverId) || {
                    driver_id: driverId,
                    driver_name: driverName,
                    total_expected: 0,
                    total_delivered: 0,
                    delivery_count: 0,
                    efficiency: 0,
                };
                existing.total_expected += d.expected_value || 0;
                existing.total_delivered += d.delivered_value || 0;
                existing.delivery_count += 1;
                driverMap.set(driverId, existing);
            });

            // Calcular eficiência por motorista
            driverMap.forEach(driver => {
                driver.efficiency = driver.total_expected > 0
                    ? (driver.total_delivered / driver.total_expected) * 100
                    : 0;
            });

            // Agrupar por viatura
            const vehicleMap = new Map<string, VehiclePerformance>();
            deliveries?.forEach(d => {
                if (!d.vehicle) return;
                const vehicleId = (d.vehicle as any).id;
                const plate = (d.vehicle as any).plate;
                const existing = vehicleMap.get(vehicleId) || {
                    vehicle_id: vehicleId,
                    plate: plate,
                    total_delivered: 0,
                    delivery_count: 0,
                    maintenance_cost: 0,
                };
                existing.total_delivered += d.delivered_value || 0;
                existing.delivery_count += 1;
                vehicleMap.set(vehicleId, existing);
            });

            // Adicionar custos de manutenção por viatura
            maintenance?.forEach(m => {
                const existing = vehicleMap.get(m.vehicle_id);
                if (existing) {
                    existing.maintenance_cost += m.cost_total || 0;
                }
            });

            const reportData: ReportData = {
                period: { start: startDate, end: endDate },
                summary: {
                    total_expected: totalExpected,
                    total_delivered: totalDelivered,
                    total_deliveries: deliveries?.length || 0,
                    efficiency: totalExpected > 0 ? (totalDelivered / totalExpected) * 100 : 0,
                    total_maintenance: totalMaintenance,
                    total_debts: totalExpected - totalDelivered,
                },
                daily: Array.from(dailyMap.values()),
                drivers: Array.from(driverMap.values()).sort((a, b) => b.total_delivered - a.total_delivered),
                vehicles: Array.from(vehicleMap.values()).sort((a, b) => b.total_delivered - a.total_delivered),
            };

            setData(reportData);
        } catch (err: any) {
            setError(err.message);
        }
        setLoading(false);
    }, [organizationId]);

    return { data, loading, error, fetchReport };
}

// Helper para obter datas de períodos
export function getPeriodDates(period: 'today' | 'week' | 'month' | 'year') {
    const today = new Date();
    const start = new Date();
    const end = new Date();

    switch (period) {
        case 'today':
            break;
        case 'week':
            start.setDate(today.getDate() - 7);
            break;
        case 'month':
            start.setMonth(today.getMonth() - 1);
            break;
        case 'year':
            start.setFullYear(today.getFullYear() - 1);
            break;
    }

    return {
        start: start.toISOString().split('T')[0],
        end: end.toISOString().split('T')[0],
    };
}
