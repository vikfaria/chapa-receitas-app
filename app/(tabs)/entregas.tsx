import { View, Text, ScrollView, Pressable, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { useContractsForDate } from '@/lib/deliveries';
import { useDriverDebts } from '@/lib/debts';
import { useExceptionsForDate, useScheduleEventsForDate } from '@/lib/calendar';
import { Contract, Vehicle, Driver } from '@/lib/supabase';

// Helper para alerts cross-platform
const showAlert = (title: string, message: string) => {
    if (Platform.OS === 'web') {
        window.alert(`${title}\n\n${message}`);
    } else {
        Alert.alert(title, message);
    }
};

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

type QuickEntryStatus = 'full' | 'partial' | 'missed';

interface ContractWithDelivery extends Contract {
    vehicle?: Vehicle;
    driver?: Driver;
    hasDelivery: boolean;
    delivery?: {
        delivered_value: number;
        status: string;
    };
}

interface QuickEntryCardProps {
    contract: ContractWithDelivery;
    onRegistar: (contractId: string, vehicleId: string, driverId: string, expectedValue: number, deliveredValue: number, status: QuickEntryStatus) => void;
    driverBalance?: number; // Saldo do motorista (>0 = deve, <=0 = liquidado)
}

function QuickEntryCard({ contract, onRegistar, driverBalance = 0 }: QuickEntryCardProps) {
    const router = useRouter();
    const [valor, setValor] = useState('');
    const [saving, setSaving] = useState(false);

    // Verifica se é entrega parcial que foi liquidada via acerto
    // O motorista está liquidado se não tem dívida pendente (balance <= 0)
    const isPartialButSettled = contract.hasDelivery &&
        contract.delivery?.status === 'partial' &&
        driverBalance <= 0;

    const handleQuickAction = async (status: QuickEntryStatus) => {

        let valorFinal = 0;
        switch (status) {
            case 'full':
                valorFinal = contract.daily_value;
                break;
            case 'partial':
                valorFinal = parseInt(valor) || 0;
                if (valorFinal === 0) {
                    Alert.alert('Erro', 'Insere o valor parcial');
                    return;
                }
                break;
            case 'missed':
                valorFinal = 0;
                break;
        }

        console.log('[QuickEntryCard] valorFinal:', valorFinal, 'Calling onRegistar...');
        setSaving(true);
        await onRegistar(
            contract.id,
            contract.vehicle_id,
            contract.driver_id,
            contract.daily_value,
            valorFinal,
            status
        );
        setSaving(false);
        console.log('[QuickEntryCard] onRegistar completed');
    };

    // Já registado
    if (contract.hasDelivery) {
        const isPartial = contract.delivery?.status === 'partial';
        const deliveredValue = contract.delivery?.delivered_value || 0;
        const expectedValue = contract.daily_value;
        const debtAmount = expectedValue - deliveredValue; // Valor em falta

        // Se é parcial mas foi liquidado, mostrar 100%
        const displayPercentage = isPartialButSettled ? 100 : Math.round((deliveredValue / expectedValue) * 100);
        const statusText = isPartialButSettled
            ? '✓ Completo (Acertado)'
            : isPartial
                ? `✓ Entregue (${displayPercentage}%)`
                : '✓ Completo';

        return (
            <View style={{ marginBottom: 12 }}>
                {/* Card principal da entrega */}
                <View style={{
                    backgroundColor: isPartialButSettled ? '#f0fdf4' : (isPartial ? '#fef9c3' : '#f0fdf4'),
                    borderRadius: 12,
                    padding: 16,
                    borderLeftWidth: 4,
                    borderLeftColor: isPartialButSettled ? '#22c55e' : (isPartial ? '#eab308' : '#22c55e'),
                }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                                🚗 {contract.vehicle?.plate || 'N/A'}
                            </Text>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {contract.driver?.name || 'N/A'}
                            </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={{ fontSize: 18, fontWeight: '700', color: isPartialButSettled ? '#22c55e' : (isPartial ? '#eab308' : '#22c55e') }}>
                                {isPartialButSettled ? formatMZN(expectedValue) : formatMZN(deliveredValue)}
                            </Text>
                            <Text style={{ fontSize: 12, color: isPartialButSettled ? '#22c55e' : (isPartial ? '#eab308' : '#22c55e') }}>
                                {statusText}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Card de dívida clicável - mostra SEMPRE para entregas parciais */}
                {isPartial && debtAmount > 0 && (
                    <Pressable
                        onPress={() => router.push('/(stack)/dividas')}
                        style={{
                            backgroundColor: isPartialButSettled ? '#f0fdf4' : '#f3f4f6',
                            borderRadius: 8,
                            padding: 12,
                            marginTop: 8,
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: isPartialButSettled ? '#bbf7d0' : '#e5e7eb',
                        }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <FontAwesome
                                name={isPartialButSettled ? 'check-circle' : 'money'}
                                size={14}
                                color={isPartialButSettled ? '#22c55e' : '#6b7280'}
                                style={{ marginRight: 6 }}
                            />
                            <Text style={{ fontSize: 14, color: isPartialButSettled ? '#22c55e' : '#6b7280' }}>
                                {isPartialButSettled ? 'Valor acertado:' : 'Valor em falta:'}
                            </Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={{
                                fontSize: 16,
                                fontWeight: '700',
                                color: isPartialButSettled ? '#22c55e' : '#374151',
                                marginRight: 4,
                            }}>
                                {formatMZN(debtAmount)}
                            </Text>
                            <FontAwesome name="chevron-right" size={12} color={isPartialButSettled ? '#22c55e' : '#9ca3af'} />
                        </View>
                    </Pressable>
                )}
            </View>
        );
    }


    // Pendente
    return (
        <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 2,
        }}>
            {/* Header */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                        🚗 {contract.vehicle?.plate || 'N/A'}
                    </Text>
                    <Text style={{ fontSize: 14, color: '#6b7280' }}>
                        {contract.driver?.name || 'N/A'}
                    </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 14, color: '#6b7280' }}>Esperado</Text>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                        {formatMZN(contract.daily_value)}
                    </Text>
                </View>
            </View>

            {/* Campo de valor */}
            <View style={{ marginTop: 16 }}>
                <TextInput
                    style={{
                        borderWidth: 1,
                        borderColor: '#e5e7eb',
                        borderRadius: 8,
                        padding: 12,
                        fontSize: 18,
                        textAlign: 'center',
                        fontWeight: '600',
                    }}
                    placeholder="Valor entregue"
                    keyboardType="numeric"
                    value={valor}
                    onChangeText={setValor}
                    editable={!saving}
                />
            </View>

            {/* Botões de acção rápida */}
            <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
                <Pressable
                    style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: pressed ? '#16a34a' : '#22c55e',
                        borderRadius: 8,
                        padding: 12,
                        alignItems: 'center',
                        opacity: saving ? 0.5 : 1,
                    })}
                    onPress={() => handleQuickAction('full')}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator color="#ffffff" size="small" />
                    ) : (
                        <Text style={{ color: '#ffffff', fontWeight: '600' }}>✓ Tudo</Text>
                    )}
                </Pressable>

                <Pressable
                    style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: pressed ? '#ca8a04' : '#eab308',
                        borderRadius: 8,
                        padding: 12,
                        alignItems: 'center',
                        opacity: saving ? 0.5 : 1,
                    })}
                    onPress={() => handleQuickAction('partial')}
                    disabled={saving}
                >
                    <Text style={{ color: '#ffffff', fontWeight: '600' }}>⚠️ Parcial</Text>
                </Pressable>

                <Pressable
                    style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: pressed ? '#dc2626' : '#ef4444',
                        borderRadius: 8,
                        padding: 12,
                        alignItems: 'center',
                        opacity: saving ? 0.5 : 1,
                    })}
                    onPress={() => handleQuickAction('missed')}
                    disabled={saving}
                >
                    <Text style={{ color: '#ffffff', fontWeight: '600' }}>✕ Faltou</Text>
                </Pressable>
            </View>
        </View>
    );
}

function EmptyState() {
    return (
        <View style={{ padding: 40, alignItems: 'center' }}>
            <FontAwesome name="calendar-o" size={48} color="#d1d5db" />
            <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                Nenhum acordo activo para hoje.{'\n'}
                Cria um acordo na aba Viaturas.
            </Text>
        </View>
    );
}

export default function EntregasScreen() {
    const router = useRouter();

    // Helper para formatar data sem problemas de timezone
    const getLocalDateString = () => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };

    // Data selection state  
    const [selectedDate, setSelectedDate] = useState(getLocalDateString);

    const { contracts, loading, addDelivery, totals, pendingCount, completedCount, fetchDeliveries } = useContractsForDate(selectedDate);
    const { debts, fetchDebts } = useDriverDebts();
    const { isRestDay, isSettlementDay, fetchExceptions } = useExceptionsForDate(selectedDate);
    const { isOwnerWorkDay, isDriverDay, isRestDay: isScheduleRestDay, fetchEvents, hasScheduleEvents } = useScheduleEventsForDate(selectedDate);

    // Refetch debts quando a tela ganha foco (volta de outra página)
    useFocusEffect(
        useCallback(() => {
            fetchDebts();
            fetchDeliveries();
            fetchExceptions();
            fetchEvents();
        }, [fetchDebts, fetchDeliveries, fetchExceptions, fetchEvents])
    );

    // Helper para obter saldo de um motorista
    const getDriverBalance = (driverId: string): number => {
        const driverDebt = debts.find(d => d.driver.id === driverId);
        return driverDebt?.balance || 0;
    };


    // Refetch quando a data muda
    useEffect(() => {
        fetchDeliveries();
    }, [selectedDate, fetchDeliveries]);

    // Date helpers
    const isToday = selectedDate === new Date().toISOString().split('T')[0];

    const formatDateLabel = (dateStr: string): string => {
        const date = new Date(dateStr + 'T00:00:00');
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (date.getTime() === today.getTime()) return 'Hoje';
        if (date.getTime() === yesterday.getTime()) return 'Ontem';

        // Format: "Seg, 16 Dez"
        const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
    };

    // Helper para formatar data sem problemas de timezone
    const formatDateToString = (date: Date): string => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const goToPreviousDay = () => {
        const date = new Date(selectedDate + 'T12:00:00'); // Meio-dia para evitar problemas de DST
        date.setDate(date.getDate() - 1);
        const newDate = formatDateToString(date);
        setSelectedDate(newDate);
    };

    const goToNextDay = () => {
        const date = new Date(selectedDate + 'T12:00:00'); // Meio-dia para evitar problemas de DST
        date.setDate(date.getDate() + 1);
        const newDate = formatDateToString(date);
        setSelectedDate(newDate);
    };

    const goToToday = () => {
        setSelectedDate(formatDateToString(new Date()));
    };

    const handleRegistar = async (
        contractId: string,
        vehicleId: string,
        driverId: string,
        expectedValue: number,
        deliveredValue: number,
        status: QuickEntryStatus
    ) => {
        const { data, error } = await addDelivery({
            vehicle_id: vehicleId,
            driver_id: driverId,
            contract_id: contractId,
            expected_value: expectedValue,
            delivered_value: deliveredValue,
            status,
        });

        if (error) {
            const errorMsg = typeof error === 'string' ? error : (error as any)?.message || 'Erro desconhecido';
            showAlert('Erro ao Registar', errorMsg);
        } else {
            // Actualização instantânea - sem alert para melhor UX
            fetchDeliveries();
            fetchDebts(); // Actualizar dívidas também
        }
    };

    const totalEsperado = contracts.reduce((acc: number, c: ContractWithDelivery) => acc + c.daily_value, 0);

    // Calcular valor efectivo por contrato:
    // - Se motorista NÃO tem dívida → valor esperado (já foi pago via acerto)
    // - Se motorista TEM dívida → valor entregue
    const calcularValorEfectivo = (contract: ContractWithDelivery): number => {
        if (!contract.hasDelivery) return 0;
        const driverBalance = getDriverBalance(contract.driver_id);
        const isSettled = driverBalance <= 0; // Motorista sem dívida
        return isSettled ? contract.daily_value : (contract.delivery?.delivered_value || 0);
    };

    // Total efectivo = soma dos valores efectivos de cada contrato
    const totalEfectivo = contracts.reduce((acc, c) => acc + calcularValorEfectivo(c), 0);

    // Progresso = total efectivo / total esperado
    const progressoReal = totalEsperado > 0
        ? Math.min(100, (totalEfectivo / totalEsperado) * 100)
        : 0;

    // Valor a mostrar: usar o total efectivo
    const valorMostrar = totalEfectivo;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            {/* Date Navigation */}
            <View style={{
                backgroundColor: '#ffffff',
                paddingVertical: 12,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <Pressable
                    onPress={goToPreviousDay}
                    style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: '#f3f4f6',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                    <FontAwesome name="chevron-left" size={16} color="#374151" />
                </Pressable>

                <Pressable onPress={goToToday} style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>
                        {formatDateLabel(selectedDate)}
                    </Text>
                    {!isToday && (
                        <Text style={{ fontSize: 12, color: '#22c55e', marginTop: 2 }}>
                            Toca para ir a Hoje
                        </Text>
                    )}
                </Pressable>

                <Pressable
                    onPress={goToNextDay}
                    style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: '#f3f4f6',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                    <FontAwesome name="chevron-right" size={16} color="#374151" />
                </Pressable>

                {/* Botão Calendário */}
                <Pressable
                    onPress={() => router.push('/(stack)/calendario')}
                    style={{
                        width: 40,
                        height: 40,
                        borderRadius: 20,
                        backgroundColor: '#8b5cf6',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginLeft: 8,
                    }}>
                    <FontAwesome name="calendar" size={16} color="#ffffff" />
                </Pressable>
            </View>

            {/* Resumo do dia */}
            <View style={{
                backgroundColor: '#ffffff',
                padding: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View>
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>
                            {progressoReal >= 100 ? 'Recebido' : 'Entregue'}
                        </Text>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#22c55e' }}>
                            {formatMZN(valorMostrar)}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>Pendentes</Text>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: pendingCount > 0 ? '#eab308' : '#22c55e' }}>
                            {pendingCount}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>Esperado</Text>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#6b7280' }}>
                            {formatMZN(totalEsperado)}
                        </Text>
                    </View>
                </View>

                {/* Progress bar */}
                {totalEsperado > 0 && (
                    <View style={{ marginTop: 12 }}>
                        <View style={{ height: 6, backgroundColor: '#e5e7eb', borderRadius: 3 }}>
                            <View style={{
                                height: 6,
                                backgroundColor: '#22c55e',
                                borderRadius: 3,
                                width: `${Math.min(progressoReal, 100)}%`,
                            }} />
                        </View>
                        <Text style={{ fontSize: 12, color: '#6b7280', textAlign: 'center', marginTop: 4 }}>
                            {Math.round(progressoReal)}% do esperado
                        </Text>
                    </View>
                )}
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {/* Banner de dia de folga (schedule_events ou exceptions) */}
                {(hasScheduleEvents ? isScheduleRestDay : isRestDay) && (
                    <Pressable
                        onPress={() => router.push('/(stack)/calendario')}
                        style={{
                            backgroundColor: '#fef3c7',
                            borderWidth: 1,
                            borderColor: '#f59e0b',
                            borderRadius: 12,
                            padding: 16,
                            marginBottom: 16,
                            flexDirection: 'row',
                            alignItems: 'center',
                        }}
                    >
                        <FontAwesome name="coffee" size={24} color="#92400e" style={{ marginRight: 12 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#92400e' }}>
                                ☕ Dia de Folga
                            </Text>
                            <Text style={{ fontSize: 12, color: '#b45309', marginTop: 2 }}>
                                Este dia está marcado como folga{hasScheduleEvents ? ' na escala automática' : ' no calendário'}.
                                Toca para alterar.
                            </Text>
                        </View>
                        <FontAwesome name="chevron-right" size={14} color="#92400e" />
                    </Pressable>
                )}

                {/* Banner de dia do motorista (schedule_events ou exceptions) */}
                {(hasScheduleEvents ? isDriverDay : isSettlementDay) && (
                    <Pressable
                        onPress={() => router.push('/(stack)/calendario')}
                        style={{
                            backgroundColor: '#ede9fe',
                            borderWidth: 1,
                            borderColor: '#8b5cf6',
                            borderRadius: 12,
                            padding: 16,
                            marginBottom: 16,
                            flexDirection: 'row',
                            alignItems: 'center',
                        }}
                    >
                        <FontAwesome name="user" size={24} color="#6b21a8" style={{ marginRight: 12 }} />
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#6b21a8' }}>
                                👤 Dia do Motorista
                            </Text>
                            <Text style={{ fontSize: 12, color: '#7c3aed', marginTop: 2 }}>
                                Este dia está reservado para o motorista{hasScheduleEvents ? ' (escala automática)' : ''}.
                                Toca para alterar.
                            </Text>
                        </View>
                        <FontAwesome name="chevron-right" size={14} color="#8b5cf6" />
                    </Pressable>
                )}

                {/* Mostrar contratos apenas em dias de trabalho do dono */}
                {(hasScheduleEvents ? (isOwnerWorkDay || (!isScheduleRestDay && !isDriverDay)) : (!isRestDay && !isSettlementDay)) ? (
                    loading ? (
                        <View style={{ padding: 40, alignItems: 'center' }}>
                            <ActivityIndicator size="large" color="#22c55e" />
                            <Text style={{ marginTop: 16, color: '#6b7280' }}>A carregar...</Text>
                        </View>
                    ) : contracts.length === 0 ? (
                        <EmptyState />
                    ) : (
                        <>
                            <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 12 }}>
                                {completedCount} de {contracts.length} entregas registadas
                            </Text>

                            {contracts.map(contract => (
                                <QuickEntryCard
                                    key={contract.id}
                                    contract={contract as ContractWithDelivery}
                                    onRegistar={handleRegistar}
                                    driverBalance={getDriverBalance(contract.driver_id)}
                                />
                            ))}
                        </>
                    )
                ) : null}
            </ScrollView>
        </SafeAreaView>
    );
}
