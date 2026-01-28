import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useReports, getPeriodDates } from '@/lib/reports';
import { exportReportToCSV, saveAndShareCSV, formatExportFilename } from '@/lib/export';

type Period = 'today' | 'week' | 'month' | 'year';

function formatMZN(valor: number): string {
    if (valor >= 1000000) {
        return (valor / 1000000).toFixed(1) + 'M MZN';
    }
    if (valor >= 1000) {
        return (valor / 1000).toFixed(0) + 'K MZN';
    }
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

function StatCard({
    label,
    value,
    color = '#111827',
    icon,
    subValue,
}: {
    label: string;
    value: string;
    color?: string;
    icon?: string;
    subValue?: string;
}) {
    return (
        <View style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            minWidth: 100,
        }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                {icon && <FontAwesome name={icon as any} size={14} color="#6b7280" style={{ marginRight: 6 }} />}
                <Text style={{ fontSize: 12, color: '#6b7280' }}>{label}</Text>
            </View>
            <Text style={{ fontSize: 20, fontWeight: '700', color }}>{value}</Text>
            {subValue && <Text style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>{subValue}</Text>}
        </View>
    );
}

function PerformanceBar({ label, value, maxValue, color }: { label: string; value: number; maxValue: number; color: string }) {
    const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
    return (
        <View style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={{ fontSize: 14, color: '#374151', fontWeight: '500' }}>{label}</Text>
                <Text style={{ fontSize: 14, color: '#374151', fontWeight: '600' }}>{formatMZN(value)}</Text>
            </View>
            <View style={{ height: 8, backgroundColor: '#e5e7eb', borderRadius: 4 }}>
                <View style={{
                    height: 8,
                    backgroundColor: color,
                    borderRadius: 4,
                    width: `${Math.min(percentage, 100)}%`,
                }} />
            </View>
        </View>
    );
}

export default function RelatoriosScreen() {
    const router = useRouter();
    const [period, setPeriod] = useState<Period>('month');
    const [exporting, setExporting] = useState(false);
    const { data, loading, fetchReport } = useReports();

    useEffect(() => {
        const dates = getPeriodDates(period);
        fetchReport(dates.start, dates.end);
    }, [period, fetchReport]);

    const handleExport = async () => {
        if (!data) {
            Alert.alert('Erro', 'Nenhum dado para exportar');
            return;
        }

        setExporting(true);
        try {
            const csv = exportReportToCSV({
                period: data.period,
                summary: data.summary,
                daily: data.daily,
                drivers: data.drivers,
            });

            const filename = formatExportFilename(`relatorio_${period}`);
            const result = await saveAndShareCSV(csv, filename);

            if (!result.success) {
                Alert.alert('Erro', result.error || 'Falha ao exportar');
            }
        } catch (error: any) {
            Alert.alert('Erro', error.message || 'Falha ao exportar');
        }
        setExporting(false);
    };

    const periods: { key: Period; label: string }[] = [
        { key: 'today', label: 'Hoje' },
        { key: 'week', label: '7 dias' },
        { key: 'month', label: '30 dias' },
        { key: 'year', label: 'Ano' },
    ];

    const maxDriverValue = data?.drivers[0]?.total_delivered || 0;
    const maxVehicleValue = data?.vehicles[0]?.total_delivered || 0;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            {/* Header */}
            <View style={{
                backgroundColor: '#ffffff',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Pressable onPress={() => router.back()} style={{ marginRight: 16 }}>
                        <FontAwesome name="arrow-left" size={20} color="#111827" />
                    </Pressable>
                    <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Relatórios</Text>
                </View>

                {/* Export Button */}
                <Pressable
                    onPress={handleExport}
                    disabled={exporting || loading || !data}
                    style={({ pressed }) => ({
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: pressed ? '#16a34a' : '#22c55e',
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                        opacity: (exporting || loading || !data) ? 0.5 : 1,
                    })}
                >
                    {exporting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                        <FontAwesome name="download" size={14} color="#ffffff" />
                    )}
                    <Text style={{ color: '#ffffff', fontWeight: '600', fontSize: 13, marginLeft: 6 }}>
                        Exportar
                    </Text>
                </Pressable>
            </View>

            {/* Period selector */}
            <View style={{
                backgroundColor: '#ffffff',
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        {periods.map(p => (
                            <Pressable
                                key={p.key}
                                onPress={() => setPeriod(p.key)}
                                style={{
                                    paddingHorizontal: 20,
                                    paddingVertical: 10,
                                    borderRadius: 20,
                                    backgroundColor: period === p.key ? '#22c55e' : '#f3f4f6',
                                }}
                            >
                                <Text style={{
                                    fontSize: 14,
                                    fontWeight: '500',
                                    color: period === p.key ? '#ffffff' : '#374151',
                                }}>
                                    {p.label}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                </ScrollView>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {loading ? (
                    <View style={{ padding: 60, alignItems: 'center' }}>
                        <ActivityIndicator size="large" color="#22c55e" />
                        <Text style={{ marginTop: 16, color: '#6b7280' }}>A calcular...</Text>
                    </View>
                ) : !data ? (
                    <View style={{ padding: 40, alignItems: 'center' }}>
                        <FontAwesome name="bar-chart" size={48} color="#d1d5db" />
                        <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280' }}>
                            Sem dados para o período
                        </Text>
                    </View>
                ) : (
                    <>
                        {/* Resumo principal */}
                        <View style={{ marginBottom: 20 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#6b7280', marginBottom: 12 }}>
                                RESUMO
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                                <StatCard
                                    label="Receita"
                                    value={formatMZN(data.summary.total_delivered)}
                                    color="#22c55e"
                                    icon="money"
                                    subValue={`de ${formatMZN(data.summary.total_expected)} esperado`}
                                />
                            </View>
                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <StatCard
                                    label="Eficiência"
                                    value={`${data.summary.efficiency.toFixed(0)}%`}
                                    color={data.summary.efficiency >= 90 ? '#22c55e' : data.summary.efficiency >= 70 ? '#eab308' : '#ef4444'}
                                    icon="line-chart"
                                />
                                <StatCard
                                    label="Entregas"
                                    value={data.summary.total_deliveries.toString()}
                                    color="#3b82f6"
                                    icon="truck"
                                />
                                <StatCard
                                    label="Manutenção"
                                    value={formatMZN(data.summary.total_maintenance)}
                                    color="#ef4444"
                                    icon="wrench"
                                />
                            </View>
                        </View>

                        {/* Lucro líquido */}
                        <View style={{
                            backgroundColor: data.summary.total_delivered - data.summary.total_maintenance > 0 ? '#dcfce7' : '#fee2e2',
                            borderRadius: 12,
                            padding: 20,
                            marginBottom: 20,
                            alignItems: 'center',
                        }}>
                            <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 4 }}>Lucro Líquido</Text>
                            <Text style={{
                                fontSize: 28,
                                fontWeight: '700',
                                color: data.summary.total_delivered - data.summary.total_maintenance > 0 ? '#166534' : '#991b1b',
                            }}>
                                {formatMZN(data.summary.total_delivered - data.summary.total_maintenance)}
                            </Text>
                            <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                                Receita - Manutenção
                            </Text>
                        </View>

                        {/* Performance por motorista */}
                        {data.drivers.length > 0 && (
                            <View style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: 16, marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 16 }}>
                                    👤 TOP MOTORISTAS
                                </Text>
                                {data.drivers.slice(0, 5).map((driver, index) => (
                                    <View key={driver.driver_id} style={{ marginBottom: index < 4 ? 12 : 0 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={{ fontSize: 12, color: '#6b7280', marginRight: 8 }}>#{index + 1}</Text>
                                                <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151' }}>{driver.driver_name}</Text>
                                            </View>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                                                    {formatMZN(driver.total_delivered)}
                                                </Text>
                                                <Text style={{
                                                    fontSize: 11,
                                                    color: driver.efficiency >= 90 ? '#22c55e' : driver.efficiency >= 70 ? '#eab308' : '#ef4444',
                                                    marginLeft: 8,
                                                    fontWeight: '600',
                                                }}>
                                                    {driver.efficiency.toFixed(0)}%
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={{ height: 6, backgroundColor: '#e5e7eb', borderRadius: 3 }}>
                                            <View style={{
                                                height: 6,
                                                backgroundColor: driver.efficiency >= 90 ? '#22c55e' : driver.efficiency >= 70 ? '#eab308' : '#ef4444',
                                                borderRadius: 3,
                                                width: `${Math.min((driver.total_delivered / maxDriverValue) * 100, 100)}%`,
                                            }} />
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Performance por viatura */}
                        {data.vehicles.length > 0 && (
                            <View style={{ backgroundColor: '#ffffff', borderRadius: 12, padding: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 16 }}>
                                    🚗 RECEITA POR VIATURA
                                </Text>
                                {data.vehicles.slice(0, 5).map((vehicle, index) => (
                                    <View key={vehicle.vehicle_id} style={{ marginBottom: index < 4 ? 12 : 0 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151' }}>{vehicle.plate}</Text>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#22c55e' }}>
                                                    {formatMZN(vehicle.total_delivered)}
                                                </Text>
                                                {vehicle.maintenance_cost > 0 && (
                                                    <Text style={{ fontSize: 11, color: '#ef4444', marginLeft: 8 }}>
                                                        -{formatMZN(vehicle.maintenance_cost)}
                                                    </Text>
                                                )}
                                            </View>
                                        </View>
                                        <View style={{ height: 6, backgroundColor: '#e5e7eb', borderRadius: 3 }}>
                                            <View style={{
                                                height: 6,
                                                backgroundColor: '#22c55e',
                                                borderRadius: 3,
                                                width: `${Math.min((vehicle.total_delivered / maxVehicleValue) * 100, 100)}%`,
                                            }} />
                                        </View>
                                    </View>
                                ))}
                            </View>
                        )}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
