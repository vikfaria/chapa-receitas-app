import { View, Text, ScrollView, Pressable, ActivityIndicator, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useCalendarData, useScheduleExceptions, CalendarDay, ExceptionType } from '@/lib/calendar';
import { generateSchedule, saveScheduleEvents, saveScheduleRule, regenerateSchedule } from '@/lib/scheduleGenerator';
import ScheduleConfigModal from '@/components/ScheduleConfigModal';
import { useOrganization } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';

// ============================================
// HELPERS
// ============================================

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

const WEEKDAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTH_NAMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

// Cores por status
function getDayColors(day: CalendarDay): { bg: string; border: string; text: string } {
    // PRIORIDADE 1: Schedule Events (escalas geradas automaticamente)
    if (day.revenueTo) {
        if (day.revenueTo === 'owner') {
            // Trabalho do Dono - VERDE
            return { bg: '#dcfce7', border: '#22c55e', text: '#166534' };
        }
        if (day.revenueTo === 'driver') {
            // Dia do Motorista - ROXO
            return { bg: '#ede9fe', border: '#8b5cf6', text: '#5b21b6' };
        }
        if (day.revenueTo === 'none') {
            // Folga - LARANJA/AMARELO
            return { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' };
        }
    }

    // PRIORIDADE 2: Manutenções
    if (day.maintenances.length > 0) {
        return { bg: '#fef3c7', border: '#f59e0b', text: '#92400e' };
    }

    // PRIORIDADE 3: Dia do Motorista (settlementDay) via exceptions antigas
    if (day.isSettlementDay || day.settlements.length > 0) {
        return { bg: '#ede9fe', border: '#8b5cf6', text: '#5b21b6' };
    }

    // PRIORIDADE 4: Entregas (status de entrega)
    if (day.deliveries.length > 0) {
        const hasPartial = day.deliveries.some(d => d.status === 'partial');
        const hasMissed = day.deliveries.some(d => d.status === 'missed');
        if (hasMissed) {
            return { bg: '#fee2e2', border: '#ef4444', text: '#991b1b' };
        }
        if (hasPartial) {
            return { bg: '#fef9c3', border: '#eab308', text: '#854d0e' };
        }
        return { bg: '#dcfce7', border: '#22c55e', text: '#166534' };
    }

    // PRIORIDADE 5: Dias de folga (sem schedule events)
    if (day.isRestDay || day.isSunday) {
        return { bg: '#f3f4f6', border: '#d1d5db', text: '#6b7280' };
    }

    // DEFAULT: Branco (dia sem dados)
    return { bg: '#ffffff', border: '#e5e7eb', text: '#111827' };
}

// ============================================
// COMPONENTE: Célula do dia
// ============================================

function CalendarDayCell({
    day,
    onPress
}: {
    day: CalendarDay;
    onPress: () => void;
}) {
    const colors = getDayColors(day);
    const dayNumber = day.date.getDate();

    return (
        <Pressable
            onPress={onPress}
            style={{
                flex: 1,
                aspectRatio: 1,
                backgroundColor: colors.bg,
                borderWidth: day.isToday ? 2 : 1,
                borderColor: day.isToday ? '#22c55e' : colors.border,
                borderRadius: 8,
                margin: 2,
                padding: 4,
                alignItems: 'center',
                justifyContent: 'center',
            }}
        >
            {/* Número do dia */}
            <Text style={{
                fontSize: 14,
                fontWeight: day.isToday ? '700' : '500',
                color: colors.text,
            }}>
                {dayNumber}
            </Text>

            {/* Indicadores */}
            <View style={{ flexDirection: 'row', marginTop: 2, gap: 2 }}>
                {day.deliveries.length > 0 && (
                    <View style={{
                        width: 6, height: 6, borderRadius: 3,
                        backgroundColor: day.deliveries.some(d => d.status === 'full') ? '#22c55e' : '#eab308'
                    }} />
                )}
                {day.settlements.length > 0 && (
                    <View style={{
                        width: 6, height: 6, borderRadius: 3,
                        backgroundColor: '#3b82f6'
                    }} />
                )}
                {day.maintenances.length > 0 && (
                    <View style={{
                        width: 6, height: 6, borderRadius: 3,
                        backgroundColor: '#f59e0b'
                    }} />
                )}
            </View>

            {/* Ícone de tipo de escala (schedule_events) */}
            {day.revenueTo && (
                <View style={{ position: 'absolute', bottom: 2, right: 2 }}>
                    <FontAwesome
                        name={
                            day.revenueTo === 'owner' ? 'briefcase' :
                                day.revenueTo === 'driver' ? 'user' :
                                    'coffee'
                        }
                        size={10}
                        color={
                            day.revenueTo === 'owner' ? '#22c55e' :
                                day.revenueTo === 'driver' ? '#8b5cf6' :
                                    '#f59e0b'
                        }
                    />
                </View>
            )}

            {/* Ícone de excepção (schedule_exceptions antigas) */}
            {day.hasException && !day.revenueTo && (
                <View style={{ position: 'absolute', top: 2, right: 2 }}>
                    <FontAwesome
                        name={day.exceptionType === 'work' ? 'briefcase' :
                            day.exceptionType === 'rest' ? 'coffee' : 'money'}
                        size={8}
                        color={day.exceptionType === 'work' ? '#22c55e' :
                            day.exceptionType === 'rest' ? '#f59e0b' : '#8b5cf6'}
                    />
                </View>
            )}
        </Pressable>
    );
}

// ============================================
// COMPONENTE: Modal do dia
// ============================================

function CalendarDayModal({
    visible,
    day,
    onClose,
    onChangeType,
    selectedContractId,
}: {
    visible: boolean;
    day: CalendarDay | null;
    onClose: () => void;
    onChangeType: (type: 'default' | 'work' | 'rest' | 'settlement') => void;
    selectedContractId?: string;
}) {
    if (!day) return null;

    const formattedDate = `${day.date.getDate()} ${MONTH_NAMES[day.date.getMonth()]}`;
    const colors = getDayColors(day);

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{
                    backgroundColor: '#ffffff',
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                    padding: 24,
                    maxHeight: '80%',
                }}>
                    {/* Header */}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>
                            {formattedDate}
                        </Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    {/* Badges */}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        {day.isToday && (
                            <View style={{ backgroundColor: '#dcfce7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }}>
                                <Text style={{ fontSize: 12, color: '#166534' }}>Hoje</Text>
                            </View>
                        )}
                        {day.isSunday && (
                            <View style={{ backgroundColor: '#e5e7eb', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }}>
                                <Text style={{ fontSize: 12, color: '#374151' }}>Domingo</Text>
                            </View>
                        )}
                        {day.hasException && (
                            <View style={{
                                backgroundColor: day.exceptionType === 'work' ? '#dcfce7' :
                                    day.exceptionType === 'rest' ? '#fef3c7' : '#ede9fe',
                                paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12
                            }}>
                                <Text style={{
                                    fontSize: 12,
                                    color: day.exceptionType === 'work' ? '#166534' :
                                        day.exceptionType === 'rest' ? '#92400e' : '#6b21a8'
                                }}>
                                    {day.exceptionType === 'work' ? '💼 Trabalho' :
                                        day.exceptionType === 'rest' ? '☕ Folga' : '👤 Dia do Motorista'}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* Editor de tipo (se contrato selecionado) */}
                    {selectedContractId ? (
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                Tipo de Dia:
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {[
                                    { key: 'default', label: 'Padrão', icon: 'calendar', color: '#6b7280' },
                                    { key: 'work', label: 'Trabalho', icon: 'briefcase', color: '#22c55e' },
                                    { key: 'rest', label: 'Folga', icon: 'coffee', color: '#f59e0b' },
                                    { key: 'settlement', label: 'Motorista', icon: 'user', color: '#8b5cf6' },
                                ].map(option => (
                                    <Pressable
                                        key={option.key}
                                        onPress={() => onChangeType(option.key as any)}
                                        style={{
                                            flex: 1,
                                            padding: 8,
                                            borderRadius: 8,
                                            backgroundColor: (option.key === 'default' && !day.hasException) ||
                                                (day.exceptionType === option.key) ? option.color + '20' : '#f3f4f6',
                                            borderWidth: 1,
                                            borderColor: (option.key === 'default' && !day.hasException) ||
                                                (day.exceptionType === option.key) ? option.color : '#e5e7eb',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <FontAwesome name={option.icon as any} size={16} color={option.color} />
                                        <Text style={{ fontSize: 10, color: option.color, marginTop: 4 }}>
                                            {option.label}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </View>
                    ) : (
                        <View style={{
                            marginBottom: 16,
                            backgroundColor: '#fef3c7',
                            padding: 12,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: '#f59e0b',
                        }}>
                            <Text style={{ fontSize: 12, color: '#92400e', textAlign: 'center' }}>
                                ⚠️ Seleciona um contrato no filtro para editar o tipo de dia
                            </Text>
                        </View>
                    )}

                    {/* Resumo financeiro */}
                    {day.hasData && (
                        <View style={{
                            backgroundColor: colors.bg,
                            padding: 12,
                            borderRadius: 8,
                            marginBottom: 16
                        }}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                                <View>
                                    <Text style={{ fontSize: 12, color: '#6b7280' }}>Esperado</Text>
                                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#374151' }}>
                                        {formatMZN(day.expectedValue)}
                                    </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={{ fontSize: 12, color: '#6b7280' }}>Entregue</Text>
                                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
                                        {formatMZN(day.deliveredValue)}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    )}

                    <ScrollView style={{ maxHeight: 300 }}>
                        {/* Lista de entregas */}
                        {day.deliveries.length > 0 && (
                            <View style={{ marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                    📦 Entregas ({day.deliveries.length})
                                </Text>
                                {day.deliveries.map(delivery => (
                                    <View key={delivery.id} style={{
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                        paddingVertical: 8,
                                        borderBottomWidth: 1,
                                        borderBottomColor: '#e5e7eb',
                                    }}>
                                        <View>
                                            <Text style={{ fontSize: 14, color: '#111827' }}>
                                                {delivery.vehicle?.plate} - {delivery.driver?.name}
                                            </Text>
                                            <Text style={{ fontSize: 12, color: '#6b7280' }}>
                                                {delivery.status === 'full' ? '✓ Completo' :
                                                    delivery.status === 'partial' ? '⚠️ Parcial' : '✕ Faltou'}
                                            </Text>
                                        </View>
                                        <Text style={{
                                            fontSize: 14,
                                            fontWeight: '600',
                                            color: delivery.status === 'full' ? '#22c55e' :
                                                delivery.status === 'partial' ? '#eab308' : '#ef4444'
                                        }}>
                                            {formatMZN(delivery.delivered_value)}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Lista de acertos */}
                        {day.settlements.length > 0 && (
                            <View style={{ marginBottom: 16 }}>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                    💰 Acertos ({day.settlements.length})
                                </Text>
                                {day.settlements.map(settlement => (
                                    <View key={settlement.id} style={{
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                        paddingVertical: 8,
                                        borderBottomWidth: 1,
                                        borderBottomColor: '#e5e7eb',
                                    }}>
                                        <Text style={{ fontSize: 14, color: '#111827' }}>
                                            {settlement.driver?.name}
                                        </Text>
                                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#3b82f6' }}>
                                            {formatMZN(settlement.amount_paid)}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {/* Lista de manutenções */}
                        {day.maintenances.length > 0 && (
                            <View>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                    🔧 Manutenções ({day.maintenances.length})
                                </Text>
                                {day.maintenances.map(maintenance => (
                                    <View key={maintenance.id} style={{
                                        flexDirection: 'row',
                                        justifyContent: 'space-between',
                                        paddingVertical: 8,
                                        borderBottomWidth: 1,
                                        borderBottomColor: '#e5e7eb',
                                    }}>
                                        <View>
                                            <Text style={{ fontSize: 14, color: '#111827' }}>
                                                {maintenance.vehicle?.plate}
                                            </Text>
                                            <Text style={{ fontSize: 12, color: '#6b7280' }}>
                                                {maintenance.description || 'Manutenção'}
                                            </Text>
                                        </View>
                                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#f59e0b' }}>
                                            -{formatMZN(maintenance.cost_total)}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}

                        {!day.hasData && (
                            <View style={{ padding: 20, alignItems: 'center' }}>
                                <FontAwesome name="calendar-o" size={32} color="#d1d5db" />
                                <Text style={{ marginTop: 8, color: '#6b7280' }}>
                                    Sem registos neste dia
                                </Text>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function CalendarioScreen() {
    const router = useRouter();
    const { organizationId } = useOrganization();
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedContractId, setSelectedContractId] = useState<string | undefined>();
    const [selectedDay, setSelectedDay] = useState<CalendarDay | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [showContractPicker, setShowContractPicker] = useState(false);
    const [showScheduleConfig, setShowScheduleConfig] = useState(false);

    const { calendarDays, contracts, loading, fetchData, monthlyTotals } = useCalendarData(currentMonth, selectedContractId);
    const { addException, deleteException } = useScheduleExceptions();

    // Navegação mensal
    const goToPreviousMonth = () => {
        setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    };

    const goToNextMonth = () => {
        setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    };

    const goToCurrentMonth = () => {
        setCurrentMonth(new Date());
    };

    // Handler para clicar num dia
    const handleDayPress = (day: CalendarDay) => {
        setSelectedDay(day);
        setShowModal(true);
    };

    // Handler para mudar tipo de dia
    const handleChangeType = async (type: 'default' | 'work' | 'rest' | 'settlement') => {
        if (!selectedContractId || !selectedDay) {
            Alert.alert('Erro', 'Seleciona um contrato primeiro');
            return;
        }

        let result;
        if (type === 'default') {
            result = await deleteException(selectedContractId, selectedDay.dateStr);
        } else {
            result = await addException({
                contract_id: selectedContractId,
                exception_date: selectedDay.dateStr,
                exception_type: type as ExceptionType,
            });
        }

        if (result?.error) {
            Alert.alert('Erro ao guardar', typeof result.error === 'string' ? result.error : JSON.stringify(result.error));
        } else {
            fetchData();
            setShowModal(false);
        }
    };

    // Handler para gerar escala
    const handleGenerateSchedule = async (config: any) => {
        if (!selectedContractId || !organizationId) {
            Alert.alert('Erro', 'Seleciona um contrato primeiro');
            return;
        }

        const selectedContract = contracts.find(c => c.id === selectedContractId);
        if (!selectedContract) return;

        try {
            const startDate = config.start_date || new Date().toISOString().split('T')[0];
            // Adicionar T00:00:00 para garantir interpretação correcta da data
            const endDate = new Date(startDate + 'T00:00:00');
            endDate.setDate(endDate.getDate() + config.days_to_generate);
            const endDateStr = endDate.toISOString().split('T')[0];

            // Regenerar (apagar eventos automáticos)
            await regenerateSchedule(selectedContract.vehicle_id, startDate, endDateStr);

            // Gerar novos eventos
            const events = await generateSchedule({
                organization_id: organizationId,
                vehicle_id: selectedContract.vehicle_id,
                contract_id: selectedContractId,
                driver_id: selectedContract.driver_id,
                scale_mode: config.scale_mode,
                config: config.config,
                start_date: startDate,
                end_date: endDateStr,
            });

            // Salvar eventos
            const { success: saveSuccess, error: saveError } = await saveScheduleEvents(events);

            if (saveSuccess) {
                // Salvar regra
                await saveScheduleRule({
                    organization_id: organizationId,
                    vehicle_id: selectedContract.vehicle_id,
                    contract_id: selectedContractId,
                    scale_mode: config.scale_mode,
                    config: config.config,
                    start_date: startDate,
                    driver_id: selectedContract.driver_id,
                    active: true,
                });

                Alert.alert('Sucesso', `Gerados ${events.length} eventos para ${config.days_to_generate} dias`);
                setShowScheduleConfig(false);
                fetchData();
            } else {
                Alert.alert('Erro ao salvar', JSON.stringify(saveError));
            }
        } catch (error) {
            console.error('[calendario] Error generating schedule:', error);
            Alert.alert('Erro', 'Erro ao gerar escala: ' + error);
        }
    };

    // Handler para resetar escala (limpar todos os eventos)
    const handleResetSchedule = async () => {
        if (!selectedContractId || !organizationId) {
            return;
        }

        const selectedContract = contracts.find(c => c.id === selectedContractId);
        if (!selectedContract) return;

        try {
            // Apagar todos os schedule_events para este veículo
            const { error: eventsError } = await supabase
                .from('schedule_events')
                .delete()
                .eq('organization_id', organizationId)
                .eq('vehicle_id', selectedContract.vehicle_id);

            // Apagar todas as schedule_exceptions para este contrato
            const { error: exceptionsError } = await supabase
                .from('schedule_exceptions')
                .delete()
                .eq('organization_id', organizationId)
                .eq('contract_id', selectedContractId);

            if (eventsError || exceptionsError) {
                console.error('[calendario] Error resetting schedule:', eventsError, exceptionsError);
                Alert.alert('Erro', 'Erro ao limpar escala');
            } else {
                Alert.alert('Sucesso', 'Escala limpa com sucesso!');
                setShowScheduleConfig(false);
                fetchData();
            }
        } catch (error) {
            console.error('[calendario] Error resetting schedule:', error);
            Alert.alert('Erro', 'Erro ao limpar escala: ' + error);
        }
    };

    // Preparar grid do calendário (adicionar dias vazios no início)
    const calendarGrid = useMemo(() => {
        if (calendarDays.length === 0) return [];

        const firstDayOfWeek = calendarDays[0].date.getDay();
        const emptyDays = Array(firstDayOfWeek).fill(null);

        return [...emptyDays, ...calendarDays];
    }, [calendarDays]);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            {/* Header */}
            <View style={{
                backgroundColor: '#ffffff',
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                <Pressable onPress={() => router.back()} style={{ marginRight: 12 }}>
                    <FontAwesome name="arrow-left" size={20} color="#374151" />
                </Pressable>
                <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827', flex: 1 }}>
                    Calendário
                </Text>
                {selectedContractId && (
                    <Pressable
                        onPress={() => setShowScheduleConfig(true)}
                        style={{
                            padding: 8,
                            backgroundColor: '#8b5cf6',
                            borderRadius: 8,
                        }}
                    >
                        <FontAwesome name="calendar-plus-o" size={18} color="#ffffff" />
                    </Pressable>
                )}
            </View>

            {/* Navegação mensal */}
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
                <Pressable onPress={goToPreviousMonth} style={{ padding: 8 }}>
                    <FontAwesome name="chevron-left" size={16} color="#374151" />
                </Pressable>

                <Pressable onPress={goToCurrentMonth}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                        {MONTH_NAMES[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                    </Text>
                </Pressable>

                <Pressable onPress={goToNextMonth} style={{ padding: 8 }}>
                    <FontAwesome name="chevron-right" size={16} color="#374151" />
                </Pressable>
            </View>

            {/* Filtro por contrato - Dropdown */}
            {contracts.length > 0 && (
                <View style={{ backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', padding: 12 }}>
                    <Pressable
                        onPress={() => setShowContractPicker(true)}
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: '#f3f4f6',
                            borderRadius: 8,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: selectedContractId ? '#22c55e' : '#e5e7eb',
                        }}
                    >
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <FontAwesome
                                name={selectedContractId ? 'car' : 'list'}
                                size={16}
                                color={selectedContractId ? '#22c55e' : '#6b7280'}
                                style={{ marginRight: 8 }}
                            />
                            <Text style={{ fontSize: 14, color: selectedContractId ? '#111827' : '#6b7280' }}>
                                {selectedContractId
                                    ? contracts.find(c => c.id === selectedContractId)?.vehicle?.plate + ' - ' + contracts.find(c => c.id === selectedContractId)?.driver?.name
                                    : 'Selecionar contrato...'}
                            </Text>
                        </View>
                        <FontAwesome name="chevron-down" size={12} color="#6b7280" />
                    </Pressable>
                </View>
            )}

            {/* Modal de seleção de contrato */}
            <Modal visible={showContractPicker} animationType="slide" transparent>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                    <View style={{
                        backgroundColor: '#ffffff',
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                        maxHeight: '60%',
                    }}>
                        <View style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: 16,
                            borderBottomWidth: 1,
                            borderBottomColor: '#e5e7eb',
                        }}>
                            <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Selecionar Contrato</Text>
                            <Pressable onPress={() => setShowContractPicker(false)}>
                                <FontAwesome name="times" size={24} color="#6b7280" />
                            </Pressable>
                        </View>
                        <ScrollView style={{ padding: 8 }}>
                            {/* Opção Todos */}
                            <Pressable
                                onPress={() => {
                                    setSelectedContractId(undefined);
                                    setShowContractPicker(false);
                                }}
                                style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    padding: 16,
                                    backgroundColor: !selectedContractId ? '#f0fdf4' : '#ffffff',
                                    borderRadius: 8,
                                    marginBottom: 4,
                                }}
                            >
                                <FontAwesome
                                    name="list"
                                    size={16}
                                    color={!selectedContractId ? '#22c55e' : '#6b7280'}
                                    style={{ marginRight: 12 }}
                                />
                                <Text style={{
                                    flex: 1,
                                    fontSize: 14,
                                    color: !selectedContractId ? '#166534' : '#374151',
                                    fontWeight: !selectedContractId ? '600' : '400',
                                }}>
                                    Todos os contratos
                                </Text>
                                {!selectedContractId && (
                                    <FontAwesome name="check" size={16} color="#22c55e" />
                                )}
                            </Pressable>

                            {/* Lista de contratos */}
                            {contracts.map(contract => (
                                <Pressable
                                    key={contract.id}
                                    onPress={() => {
                                        setSelectedContractId(contract.id);
                                        setShowContractPicker(false);
                                    }}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        padding: 16,
                                        backgroundColor: selectedContractId === contract.id ? '#f0fdf4' : '#ffffff',
                                        borderRadius: 8,
                                        marginBottom: 4,
                                    }}
                                >
                                    <FontAwesome
                                        name="car"
                                        size={16}
                                        color={selectedContractId === contract.id ? '#22c55e' : '#6b7280'}
                                        style={{ marginRight: 12 }}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={{
                                            fontSize: 14,
                                            color: selectedContractId === contract.id ? '#166534' : '#374151',
                                            fontWeight: selectedContractId === contract.id ? '600' : '400',
                                        }}>
                                            {contract.vehicle?.plate}
                                        </Text>
                                        <Text style={{ fontSize: 12, color: '#6b7280' }}>
                                            {contract.driver?.name}
                                        </Text>
                                    </View>
                                    {selectedContractId === contract.id && (
                                        <FontAwesome name="check" size={16} color="#22c55e" />
                                    )}
                                </Pressable>
                            ))}
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color="#22c55e" />
                </View>
            ) : (
                <ScrollView style={{ flex: 1 }}>
                    {/* Cabeçalho dos dias da semana */}
                    <View style={{
                        flexDirection: 'row',
                        backgroundColor: '#ffffff',
                        paddingVertical: 8,
                        paddingHorizontal: 4,
                    }}>
                        {WEEKDAY_NAMES.map(day => (
                            <View key={day} style={{ flex: 1, alignItems: 'center' }}>
                                <Text style={{ fontSize: 12, fontWeight: '600', color: '#6b7280' }}>
                                    {day}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {/* Grid do calendário */}
                    <View style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        backgroundColor: '#ffffff',
                        paddingHorizontal: 4,
                        paddingBottom: 8,
                    }}>
                        {calendarGrid.map((day, index) => (
                            <View key={index} style={{ width: '14.28%' }}>
                                {day ? (
                                    <CalendarDayCell day={day} onPress={() => handleDayPress(day)} />
                                ) : (
                                    <View style={{ flex: 1, aspectRatio: 1, margin: 2 }} />
                                )}
                            </View>
                        ))}
                    </View>

                    {/* Legenda */}
                    <View style={{
                        backgroundColor: '#ffffff',
                        margin: 16,
                        padding: 16,
                        borderRadius: 12,
                    }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 }}>
                            Legenda
                        </Text>

                        {/* Tipos de dia */}
                        <Text style={{ fontSize: 12, fontWeight: '500', color: '#6b7280', marginBottom: 8 }}>
                            Tipos de Dia
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 16 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <FontAwesome name="briefcase" size={14} color="#22c55e" style={{ marginRight: 6 }} />
                                <Text style={{ fontSize: 12, color: '#374151' }}>Trabalho</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <FontAwesome name="coffee" size={14} color="#f59e0b" style={{ marginRight: 6 }} />
                                <Text style={{ fontSize: 12, color: '#374151' }}>Folga</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <FontAwesome name="user" size={14} color="#8b5cf6" style={{ marginRight: 6 }} />
                                <Text style={{ fontSize: 12, color: '#374151' }}>Dia do Motorista</Text>
                            </View>
                        </View>

                        {/* Status de entregas */}
                        <Text style={{ fontSize: 12, fontWeight: '500', color: '#6b7280', marginBottom: 8 }}>
                            Status de Entregas
                        </Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                            {[
                                { color: '#22c55e', label: 'Completo' },
                                { color: '#eab308', label: 'Parcial' },
                                { color: '#ef4444', label: 'Faltou' },
                                { color: '#f59e0b', label: 'Manutenção' },
                            ].map(item => (
                                <View key={item.label} style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <View style={{
                                        width: 12, height: 12, borderRadius: 6,
                                        backgroundColor: item.color, marginRight: 4
                                    }} />
                                    <Text style={{ fontSize: 12, color: '#6b7280' }}>{item.label}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Resumo mensal */}
                    <View style={{
                        backgroundColor: '#ffffff',
                        marginHorizontal: 16,
                        marginBottom: 16,
                        padding: 16,
                        borderRadius: 12,
                    }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 }}>
                            Resumo do Mês
                        </Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={{ color: '#6b7280' }}>Dias de trabalho</Text>
                            <Text style={{ fontWeight: '600', color: '#111827' }}>{monthlyTotals.totalWorkDays}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={{ color: '#6b7280' }}>Dias com entregas</Text>
                            <Text style={{ fontWeight: '600', color: '#111827' }}>{monthlyTotals.daysWithDelivery}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <Text style={{ color: '#6b7280' }}>Esperado</Text>
                            <Text style={{ fontWeight: '600', color: '#6b7280' }}>{formatMZN(monthlyTotals.totalExpected)}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                            <Text style={{ color: '#6b7280' }}>Entregue</Text>
                            <Text style={{ fontWeight: '600', color: '#22c55e' }}>{formatMZN(monthlyTotals.totalDelivered)}</Text>
                        </View>
                    </View>
                </ScrollView>
            )}

            {/* Modal do dia */}
            <CalendarDayModal
                visible={showModal}
                day={selectedDay}
                onClose={() => setShowModal(false)}
                onChangeType={handleChangeType}
                selectedContractId={selectedContractId}
            />

            {/* Modal de configuração de escala */}
            <ScheduleConfigModal
                visible={showScheduleConfig}
                onClose={() => setShowScheduleConfig(false)}
                contract={contracts.find(c => c.id === selectedContractId)}
                onGenerate={handleGenerateSchedule}
                onReset={handleResetSchedule}
            />
        </SafeAreaView>
    );
}
