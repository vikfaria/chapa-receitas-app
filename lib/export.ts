/**
 * Export Utilities
 * Functions for exporting data to CSV format
 */

import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Delivery } from './supabase';

/**
 * Convert array of objects to CSV string
 */
export function toCSV<T extends Record<string, any>>(
    data: T[],
    columns: { key: keyof T; label: string }[]
): string {
    if (data.length === 0) return '';

    // Header row
    const header = columns.map(col => `"${col.label}"`).join(',');

    // Data rows
    const rows = data.map(item =>
        columns.map(col => {
            const value = item[col.key];
            if (value === null || value === undefined) return '""';
            if (typeof value === 'string') return `"${value.replace(/"/g, '""')}"`;
            if (typeof value === 'number') return value.toString();
            if (value instanceof Date) return `"${value.toISOString()}"`;
            return `"${String(value).replace(/"/g, '""')}"`;
        }).join(',')
    );

    return [header, ...rows].join('\n');
}

/**
 * Export deliveries to CSV
 */
export function exportDeliveriesToCSV(deliveries: Delivery[]): string {
    const columns = [
        { key: 'date' as const, label: 'Data' },
        { key: 'expected_value' as const, label: 'Valor Esperado' },
        { key: 'delivered_value' as const, label: 'Valor Entregue' },
        { key: 'status' as const, label: 'Estado' },
        { key: 'notes' as const, label: 'Observações' },
    ];

    // Add vehicle/driver info if available
    const enrichedData = deliveries.map(d => ({
        ...d,
        vehicle_plate: (d as any).vehicle?.plate || '',
        driver_name: (d as any).driver?.name || '',
    }));

    const allColumns = [
        { key: 'date' as keyof typeof enrichedData[0], label: 'Data' },
        { key: 'vehicle_plate' as keyof typeof enrichedData[0], label: 'Viatura' },
        { key: 'driver_name' as keyof typeof enrichedData[0], label: 'Motorista' },
        { key: 'expected_value' as keyof typeof enrichedData[0], label: 'Valor Esperado (MZN)' },
        { key: 'delivered_value' as keyof typeof enrichedData[0], label: 'Valor Entregue (MZN)' },
        { key: 'status' as keyof typeof enrichedData[0], label: 'Estado' },
        { key: 'notes' as keyof typeof enrichedData[0], label: 'Observações' },
    ];

    return toCSV(enrichedData, allColumns);
}

/**
 * Export report data to CSV
 */
export function exportReportToCSV(reportData: {
    period: { start: string; end: string };
    summary: {
        total_expected: number;
        total_delivered: number;
        total_deliveries: number;
        efficiency: number;
        total_maintenance: number;
    };
    daily: { date: string; expected: number; delivered: number; count: number }[];
    drivers: { driver_name: string; total_delivered: number; delivery_count: number; efficiency: number }[];
}): string {
    const lines: string[] = [];

    // Summary section
    lines.push('=== RESUMO ===');
    lines.push(`Período,${reportData.period.start} a ${reportData.period.end}`);
    lines.push(`Total Esperado,${reportData.summary.total_expected} MZN`);
    lines.push(`Total Entregue,${reportData.summary.total_delivered} MZN`);
    lines.push(`Total Entregas,${reportData.summary.total_deliveries}`);
    lines.push(`Eficiência,${reportData.summary.efficiency.toFixed(1)}%`);
    lines.push(`Custos Manutenção,${reportData.summary.total_maintenance} MZN`);
    lines.push('');

    // Daily breakdown
    lines.push('=== POR DIA ===');
    lines.push('Data,Esperado,Entregue,Entregas');
    reportData.daily.forEach(d => {
        lines.push(`${d.date},${d.expected},${d.delivered},${d.count}`);
    });
    lines.push('');

    // Driver performance
    lines.push('=== POR MOTORISTA ===');
    lines.push('Motorista,Total Entregue,Entregas,Eficiência');
    reportData.drivers.forEach(d => {
        lines.push(`${d.driver_name},${d.total_delivered},${d.delivery_count},${d.efficiency.toFixed(1)}%`);
    });

    return lines.join('\n');
}

/**
 * Save CSV to file and share
 */
export async function saveAndShareCSV(
    csvContent: string,
    filename: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const filePath = `${FileSystem.cacheDirectory}${filename}`;

        // Write file
        await FileSystem.writeAsStringAsync(filePath, csvContent, {
            encoding: FileSystem.EncodingType.UTF8,
        });

        // Check if sharing is available
        const isAvailable = await Sharing.isAvailableAsync();
        if (!isAvailable) {
            return { success: false, error: 'Sharing not available on this device' };
        }

        // Share file
        await Sharing.shareAsync(filePath, {
            mimeType: 'text/csv',
            dialogTitle: `Exportar ${filename}`,
            UTI: 'public.comma-separated-values-text',
        });

        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message || 'Failed to export' };
    }
}

/**
 * Format filename with date
 */
export function formatExportFilename(prefix: string, extension: string = 'csv'): string {
    const date = new Date().toISOString().split('T')[0];
    return `${prefix}_${date}.${extension}`;
}
