import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, Contract, Vehicle, Driver } from './supabase';
import { useOrganization } from './hooks';

// ============================================
// TIPOS
// ============================================

export type ScheduleType = 'daily' | 'n_work_m_rest' | 'weekdays' | 'custom';
export type ExceptionType = 'work' | 'rest' | 'settlement';

export interface ScheduleException {
    id: string;
    organization_id: string;
    contract_id: string;
    exception_date: string;
    exception_type: ExceptionType;  // Renomeado de 'type' para evitar conflito
    notes?: string;
    created_at: string;
}

export interface ScheduleEvent {
    id: string;
    organization_id: string;
    vehicle_id: string;
    contract_id?: string;
    date: string;
    day_type: 'work' | 'rest';
    revenue_to?: 'owner' | 'driver' | 'none';
    driver_id?: string;
    source: 'auto' | 'manual';
    manual_override: boolean;
}

export interface ContractWithSchedule extends Contract {
    schedule_type: ScheduleType;
    work_days_n: number;
    rest_days_m: number;
    weekdays: number[];
    sunday_discount: number;
    start_date: string;
    vehicle?: Vehicle;
    driver?: Driver;
}

export interface CalendarDelivery {
    id: string;
    vehicle_id: string;
    driver_id: string;
    expected_value: number;
    delivered_value: number;
    status: 'full' | 'partial' | 'missed';
    vehicle?: { plate: string };
    driver?: { name: string };
}

export interface CalendarSettlement {
    id: string;
    driver_id: string;
    amount_paid: number;
    driver?: { name: string };
}

export interface CalendarMaintenance {
    id: string;
    vehicle_id: string;
    description?: string;
    cost_total: number;
    vehicle?: { plate: string };
}

export interface CalendarDay {
    date: Date;
    dateStr: string;
    isWorkDay: boolean;
    isRestDay: boolean;
    isSettlementDay: boolean;
    isSunday: boolean;
    isToday: boolean;
    hasException: boolean;
    exceptionType?: ExceptionType;
    revenueTo?: 'owner' | 'driver' | 'none';  // Novo: de schedule_events
    deliveries: CalendarDelivery[];
    settlements: CalendarSettlement[];
    maintenances: CalendarMaintenance[];
    expectedValue: number;
    deliveredValue: number;
    hasData: boolean;
}

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

// Formatar data para string YYYY-MM-DD
function formatDateStr(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Verificar se duas datas são o mesmo dia
function isSameDay(date1: Date, date2: Date): boolean {
    return formatDateStr(date1) === formatDateStr(date2);
}

// Verificar se é domingo
function isSunday(date: Date): boolean {
    return date.getDay() === 0;
}

// Calcular diferença em dias
function differenceInDays(date1: Date, date2: Date): number {
    const diffTime = date1.getTime() - date2.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

// Obter primeiro dia do mês
function startOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

// Obter último dia do mês
function endOfMonth(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

// Obter todos os dias de um mês
function getDaysInMonth(month: Date): Date[] {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    const days: Date[] = [];

    const current = new Date(start);
    while (current <= end) {
        days.push(new Date(current));
        current.setDate(current.getDate() + 1);
    }

    return days;
}

// ============================================
// LÓGICA DE ESCALA
// ============================================

/**
 * Determina se uma data é dia de trabalho baseado no tipo de escala
 */
export function isWorkDayBySchedule(
    date: Date,
    contract: ContractWithSchedule,
    exceptions: ScheduleException[]
): { isWorkDay: boolean; isSettlementDay: boolean; hasException: boolean; exceptionType?: ExceptionType } {
    const dateStr = formatDateStr(date);

    // 1. Verificar excepções primeiro (maior prioridade)
    const exception = exceptions.find(e => e.exception_date === dateStr);
    if (exception) {
        return {
            isWorkDay: exception.exception_type === 'work',
            isSettlementDay: exception.exception_type === 'settlement',
            hasException: true,
            exceptionType: exception.exception_type,
        };
    }

    // 2. Calcular baseado no tipo de escala
    let isWorkDay = true;

    switch (contract.schedule_type) {
        case 'daily':
            // Todos os dias são trabalho (excepto se excepção)
            isWorkDay = true;
            break;

        case 'n_work_m_rest': {
            // Ciclo rotativo: N dias trabalho, M dias folga
            const startDate = new Date(contract.start_date + 'T00:00:00');
            const cycleLength = contract.work_days_n + contract.rest_days_m;
            const daysSinceStart = differenceInDays(date, startDate);
            const positionInCycle = ((daysSinceStart % cycleLength) + cycleLength) % cycleLength;
            isWorkDay = positionInCycle < contract.work_days_n;
            break;
        }

        case 'weekdays': {
            // Dias específicos da semana
            const dayOfWeek = date.getDay();
            isWorkDay = contract.weekdays?.includes(dayOfWeek) ?? true;
            break;
        }

        case 'custom':
            // Custom requer lookup específico - assumir trabalho se não há excepção
            isWorkDay = true;
            break;
    }

    return {
        isWorkDay,
        isSettlementDay: false,
        hasException: false,
    };
}

/**
 * Calcular valor esperado para uma data
 */
export function calculateExpectedValue(
    date: Date,
    contract: ContractWithSchedule,
    isWorkDay: boolean
): number {
    if (!isWorkDay) return 0;

    const sundayDiscount = contract.sunday_discount || 0;
    const dailyValue = contract.daily_value || 0;

    if (isSunday(date)) {
        return Math.max(0, dailyValue - sundayDiscount);
    }

    return dailyValue;
}

// ============================================
// HOOK: useCalendarData
// ============================================

export function useCalendarData(month: Date, contractId?: string) {
    const { organizationId } = useOrganization();
    const [exceptions, setExceptions] = useState<ScheduleException[]>([]);
    const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[]>([]);
    const [deliveries, setDeliveries] = useState<CalendarDelivery[]>([]);
    const [settlements, setSettlements] = useState<CalendarSettlement[]>([]);
    const [maintenances, setMaintenances] = useState<CalendarMaintenance[]>([]);
    const [contracts, setContracts] = useState<ContractWithSchedule[]>([]);
    const [loading, setLoading] = useState(true);

    // Range do mês
    const monthStart = formatDateStr(startOfMonth(month));
    const monthEnd = formatDateStr(endOfMonth(month));

    const fetchData = useCallback(async () => {
        if (!organizationId) return;

        setLoading(true);

        try {
            // Carregar contratos
            let contractQuery = supabase
                .from('contracts')
                .select(`
                    *,
                    vehicle:vehicles(id, plate, model),
                    driver:drivers(id, name)
                `)
                .eq('organization_id', organizationId)
                .eq('active', true);

            if (contractId) {
                contractQuery = contractQuery.eq('id', contractId);
            }

            const { data: contractsData } = await contractQuery;
            setContracts(contractsData || []);

            // Carregar excepções do mês
            let exceptionsQuery = supabase
                .from('schedule_exceptions')
                .select('*')
                .eq('organization_id', organizationId)
                .gte('exception_date', monthStart)
                .lte('exception_date', monthEnd);

            if (contractId) {
                exceptionsQuery = exceptionsQuery.eq('contract_id', contractId);
            }

            const { data: exceptionsData } = await exceptionsQuery;
            setExceptions(exceptionsData || []);

            // Carregar eventos de escala (schedule_events)
            let eventsQuery = supabase
                .from('schedule_events')
                .select('*')
                .eq('organization_id', organizationId)
                .gte('date', monthStart)
                .lte('date', monthEnd);

            if (contractId) {
                eventsQuery = eventsQuery.eq('contract_id', contractId);
            }

            const { data: eventsData } = await eventsQuery;
            setScheduleEvents(eventsData || []);

            // Carregar entregas do mês
            const { data: deliveriesData } = await supabase
                .from('deliveries')
                .select(`
                    id, vehicle_id, driver_id, expected_value, delivered_value, status, date,
                    vehicle:vehicles(plate),
                    driver:drivers(name)
                `)
                .eq('organization_id', organizationId)
                .gte('date', monthStart)
                .lte('date', monthEnd);
            setDeliveries((deliveriesData as any) || []);

            // Carregar acertos do mês
            const { data: settlementsData } = await supabase
                .from('settlements')
                .select(`
                    id, driver_id, amount_paid, date,
                    driver:drivers(name)
                `)
                .eq('organization_id', organizationId)
                .gte('date', monthStart)
                .lte('date', monthEnd);
            setSettlements((settlementsData as any) || []);

            // Carregar manutenções do mês
            const { data: maintenancesData } = await supabase
                .from('maintenance_records')
                .select(`
                    id, vehicle_id, description, cost_total, date,
                    vehicle:vehicles(plate)
                `)
                .eq('organization_id', organizationId)
                .gte('date', monthStart)
                .lte('date', monthEnd);
            setMaintenances((maintenancesData as any) || []);

        } catch (error) {
            if (__DEV__) {
                console.error('[calendar] Fetch error:', error);
            }
        }

        setLoading(false);
    }, [organizationId, monthStart, monthEnd, contractId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Calcular dias do calendário
    const calendarDays = useMemo((): CalendarDay[] => {
        const days = getDaysInMonth(month);
        const today = new Date();

        return days.map(date => {
            const dateStr = formatDateStr(date);
            const dayIsSunday = isSunday(date);
            const dayIsToday = isSameDay(date, today);

            // Obter dados do dia
            const dayDeliveries = deliveries.filter((d: any) => d.date === dateStr);
            const daySettlements = settlements.filter((s: any) => s.date === dateStr);
            const dayMaintenances = maintenances.filter((m: any) => m.date === dateStr);

            // Calcular valores
            const expectedValue = dayDeliveries.reduce((acc, d) => acc + (d.expected_value || 0), 0);
            const deliveredValue = dayDeliveries.reduce((acc, d) => acc + (d.delivered_value || 0), 0);

            // Determinar status de trabalho (usar primeiro contrato ou o selecionado)
            let isWorkDay = true;
            let isSettlementDay = false;
            let hasException = false;
            let exceptionType: ExceptionType | undefined;
            let revenueTo: 'owner' | 'driver' | 'none' | undefined;

            // Verificar schedule_events primeiro (prioridade sobre exceptions)
            const scheduleEvent = scheduleEvents.find(e => e.date === dateStr);
            if (scheduleEvent) {
                isWorkDay = scheduleEvent.day_type === 'work';
                revenueTo = scheduleEvent.revenue_to;
                // Se é settlement no schedule_events, marcar como settlementDay
                if (scheduleEvent.revenue_to === 'driver') {
                    // Nota: revenue_to='driver' pode ser dia do motorista ou settlement
                    // Mantemos isWorkDay=true se day_type='work'
                }
            }

            const contract = contracts[0];
            if (contract) {
                const result = isWorkDayBySchedule(date, contract, exceptions);
                // Se não há schedule_event, usar o resultado da escala do contrato
                if (!scheduleEvent) {
                    isWorkDay = result.isWorkDay;
                    isSettlementDay = result.isSettlementDay;
                }
                hasException = result.hasException;
                exceptionType = result.exceptionType;
            }

            return {
                date,
                dateStr,
                isWorkDay,
                isRestDay: !isWorkDay && !isSettlementDay,
                isSettlementDay,
                isSunday: dayIsSunday,
                isToday: dayIsToday,
                hasException,
                exceptionType,
                revenueTo,  // Novo campo
                deliveries: dayDeliveries,
                settlements: daySettlements,
                maintenances: dayMaintenances,
                expectedValue,
                deliveredValue,
                hasData: dayDeliveries.length > 0 || daySettlements.length > 0 || dayMaintenances.length > 0,
            };
        });
    }, [month, contracts, exceptions, scheduleEvents, deliveries, settlements, maintenances]);

    // Calcular totais mensais
    const monthlyTotals = useMemo(() => {
        const workDays = calendarDays.filter(d => d.isWorkDay);
        const daysWithDelivery = calendarDays.filter(d => d.deliveries.length > 0);

        return {
            totalWorkDays: workDays.length,
            totalRestDays: calendarDays.length - workDays.length,
            totalExpected: calendarDays.reduce((acc, d) => acc + d.expectedValue, 0),
            totalDelivered: calendarDays.reduce((acc, d) => acc + d.deliveredValue, 0),
            daysWithDelivery: daysWithDelivery.length,
            daysWithSettlement: calendarDays.filter(d => d.settlements.length > 0).length,
            daysWithMaintenance: calendarDays.filter(d => d.maintenances.length > 0).length,
        };
    }, [calendarDays]);

    return {
        calendarDays,
        contracts,
        loading,
        fetchData,
        monthlyTotals,
    };
}

// ============================================
// HOOK: useScheduleExceptions
// ============================================

export function useScheduleExceptions(contractId?: string) {
    const { organizationId } = useOrganization();
    const [loading, setLoading] = useState(false);

    const addException = async (exception: {
        contract_id: string;
        exception_date: string;
        exception_type: ExceptionType;
        notes?: string;
    }) => {
        if (!organizationId) {
            return { error: 'No organization' };
        }

        setLoading(true);

        const { data, error } = await supabase
            .from('schedule_exceptions')
            .upsert({
                ...exception,
                organization_id: organizationId,
            }, {
                onConflict: 'contract_id,exception_date',
            })
            .select()
            .single();

        if (error && __DEV__) {
            console.error('[calendar] Exception save error:', error);
        }

        setLoading(false);
        return { data, error };
    };

    const deleteException = async (contractId: string, exceptionDate: string) => {
        setLoading(true);

        const { error } = await supabase
            .from('schedule_exceptions')
            .delete()
            .eq('contract_id', contractId)
            .eq('exception_date', exceptionDate);

        setLoading(false);
        return { error };
    };

    const toggleDayType = async (
        contractId: string,
        date: string,
        currentType?: ExceptionType
    ) => {
        // Ciclo: sem excepção -> trabalho -> folga -> acerto -> sem excepção
        if (!currentType) {
            return addException({ contract_id: contractId, exception_date: date, exception_type: 'work' });
        } else if (currentType === 'work') {
            return addException({ contract_id: contractId, exception_date: date, exception_type: 'rest' });
        } else if (currentType === 'rest') {
            return addException({ contract_id: contractId, exception_date: date, exception_type: 'settlement' });
        } else {
            return deleteException(contractId, date);
        }
    };

    return {
        addException,
        deleteException,
        toggleDayType,
        loading,
    };
}

// ============================================
// HOOK: useExceptionsForDate
// Verifica excepções para uma data específica
// ============================================

export function useExceptionsForDate(date: string) {
    const { organizationId } = useOrganization();
    const [exceptions, setExceptions] = useState<ScheduleException[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchExceptions = useCallback(async () => {
        if (!organizationId || !date) {
            setLoading(false);
            return;
        }

        setLoading(true);
        const { data, error } = await supabase
            .from('schedule_exceptions')
            .select('*')
            .eq('organization_id', organizationId)
            .eq('exception_date', date);

        if (!error && data) {
            setExceptions(data);
        }
        setLoading(false);
    }, [organizationId, date]);

    useEffect(() => {
        fetchExceptions();
    }, [fetchExceptions]);

    // Verificar se algum contrato tem este dia como folga
    const isRestDay = exceptions.some(e => e.exception_type === 'rest');
    const isWorkDay = exceptions.some(e => e.exception_type === 'work');
    const isSettlementDay = exceptions.some(e => e.exception_type === 'settlement');

    return {
        exceptions,
        loading,
        fetchExceptions,
        isRestDay,
        isWorkDay,
        isSettlementDay,
    };
}

// ============================================
// HOOK: useScheduleEventsForDate
// Verifica schedule_events para uma data específica
// ============================================

export function useScheduleEventsForDate(date: string) {
    const { organizationId } = useOrganization();
    const [events, setEvents] = useState<ScheduleEvent[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchEvents = useCallback(async () => {
        if (!organizationId || !date) {
            setLoading(false);
            return;
        }

        setLoading(true);

        // Carregar do cache primeiro
        try {
            const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
            const cacheKey = `@chapa_schedule_${organizationId}_${date}`;
            const cached = await AsyncStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed.data) {
                    setEvents(parsed.data);
                }
            }
        } catch (e) {
            // Ignore cache errors
        }

        // Verificar se está online
        try {
            const { checkIsOnline } = await import('./network');
            const online = await checkIsOnline();
            if (!online) {
                setLoading(false);
                return;
            }
        } catch (e) {
            // If network check fails, try to fetch anyway
        }

        const { data, error } = await supabase
            .from('schedule_events')
            .select('*')
            .eq('organization_id', organizationId)
            .eq('date', date);

        if (!error && data) {
            setEvents(data);
            // Salvar no cache
            try {
                const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
                const cacheKey = `@chapa_schedule_${organizationId}_${date}`;
                await AsyncStorage.setItem(cacheKey, JSON.stringify({ data, timestamp: Date.now() }));
            } catch (e) {
                // Ignore cache errors
            }
        }
        setLoading(false);
    }, [organizationId, date]);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    // Verificar tipos de dia baseado em revenue_to
    const isOwnerWorkDay = events.some(e => e.day_type === 'work' && e.revenue_to === 'owner');
    const isDriverDay = events.some(e => e.revenue_to === 'driver');
    const isRestDay = events.some(e => e.day_type === 'rest' || e.revenue_to === 'none');

    return {
        events,
        loading,
        fetchEvents,
        isOwnerWorkDay,
        isDriverDay,
        isRestDay,
        hasScheduleEvents: events.length > 0,
    };
}
