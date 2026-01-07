import { supabase } from './supabase';

// ============================================
// TIPOS
// ============================================

export type ScaleMode = 'weekly_fixed' | 'custom' | 'manual';
export type DayType = 'work' | 'rest';
export type RevenueTo = 'owner' | 'driver' | 'none';

export interface ScheduleEvent {
    id?: string;
    organization_id: string;
    vehicle_id: string;
    contract_id?: string;
    date: string;
    day_type: DayType;
    revenue_to?: RevenueTo;
    driver_id?: string;
    source: 'auto' | 'manual';
    manual_override: boolean;
    meta?: Record<string, any>;
}

export interface ScheduleRule {
    id?: string;
    organization_id: string;
    vehicle_id: string;
    contract_id?: string;
    scale_mode: ScaleMode;
    config: Record<string, any>;
    start_date: string;
    driver_id?: string;
    active: boolean;
}

export interface GenerateScheduleParams {
    organization_id: string;
    vehicle_id: string;
    contract_id?: string;
    driver_id?: string;
    scale_mode: ScaleMode;
    config: Record<string, any>;
    start_date: string;
    end_date: string;
}

// ============================================
// HELPERS
// ============================================

function addDays(dateStr: string, days: number): string {
    const date = new Date(dateStr + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().split('T')[0];
}

function daysBetween(start: string, end: string): number {
    const startDate = new Date(start + 'T00:00:00Z');
    const endDate = new Date(end + 'T00:00:00Z');
    return Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
}

function getDayOfWeek(dateStr: string): number {
    const date = new Date(dateStr + 'T00:00:00Z');
    return date.getUTCDay(); // 0=Dom, 1=Seg, ..., 6=Sáb
}

// ============================================
// MODO 1: WEEKLY FIXED
// Padrão: Seg-Sex = Dono, Sáb = Motorista, Dom = Folga
// ============================================

export function generateWeeklyFixed(params: GenerateScheduleParams): ScheduleEvent[] {
    const {
        organization_id,
        vehicle_id,
        contract_id,
        driver_id,
        start_date,
        end_date,
        config,
    } = params;

    const {
        rest_day = 0,           // 0=Domingo
        driver_day = 6,         // 6=Sábado
        owner_days = [1, 2, 3, 4, 5] // Seg-Sex
    } = config;

    const events: ScheduleEvent[] = [];
    const totalDays = daysBetween(start_date, end_date) + 1;

    for (let i = 0; i < totalDays; i++) {
        const currentDate = addDays(start_date, i);
        const dayOfWeek = getDayOfWeek(currentDate);

        let day_type: DayType;
        let revenue_to: RevenueTo;

        if (dayOfWeek === rest_day) {
            day_type = 'rest';
            revenue_to = 'none';
        } else if (dayOfWeek === driver_day) {
            day_type = 'work';
            revenue_to = 'driver';
        } else if (owner_days.includes(dayOfWeek)) {
            day_type = 'work';
            revenue_to = 'owner';
        } else {
            day_type = 'rest';
            revenue_to = 'none';
        }

        events.push({
            organization_id,
            vehicle_id,
            contract_id,
            date: currentDate,
            day_type,
            revenue_to,
            driver_id: revenue_to === 'driver' ? driver_id : undefined,
            source: 'auto',
            manual_override: false,
            meta: {
                scale_mode: 'weekly_fixed',
                day_of_week: dayOfWeek,
            },
        });
    }

    return events;
}

// ============================================
// MODO 2: CYCLIC 2/1 (DEPRECATED)
// Padrão: TT P TT P... com regra 5 dono + 1 motorista
// ============================================

/**
 * @deprecated This mode has been removed from the UI but kept for backward compatibility
 * with existing schedules in the database. Use 'custom' mode instead.
 */
export function generateCyclic2_1(params: GenerateScheduleParams): ScheduleEvent[] {
    const {
        organization_id,
        vehicle_id,
        contract_id,
        driver_id,
        start_date,
        end_date,
        config,
    } = params;

    const {
        work_days = 2,
        rest_days = 1,
        owner_work_count = 5,
        driver_work_count = 1,
    } = config;

    const events: ScheduleEvent[] = [];
    const totalDays = daysBetween(start_date, end_date) + 1;
    const cycleLength = work_days + rest_days;

    let workDayCounter = 0; // Contador de dias de trabalho
    let revenueCounter = 0; // Contador para ciclo dono/motorista

    for (let i = 0; i < totalDays; i++) {
        const currentDate = addDays(start_date, i);
        const positionInCycle = i % cycleLength;
        const isWorkDay = positionInCycle < work_days;

        let day_type: DayType;
        let revenue_to: RevenueTo;

        if (isWorkDay) {
            day_type = 'work';
            workDayCounter++;

            // Determinar se é dono ou motorista
            if (revenueCounter < owner_work_count) {
                revenue_to = 'owner';
                revenueCounter++;
            } else {
                revenue_to = 'driver';
                revenueCounter++;

                // Reiniciar ciclo após completar owner + driver
                if (revenueCounter >= (owner_work_count + driver_work_count)) {
                    revenueCounter = 0;
                }
            }
        } else {
            day_type = 'rest';
            revenue_to = 'none';
        }

        events.push({
            organization_id,
            vehicle_id,
            contract_id,
            date: currentDate,
            day_type,
            revenue_to,
            driver_id: revenue_to === 'driver' ? driver_id : undefined,
            source: 'auto',
            manual_override: false,
            meta: {
                scale_mode: 'cyclic_2_1',
                cycle_index: i,
                position_in_cycle: positionInCycle,
                work_day_number: workDayCounter,
                revenue_counter: revenueCounter,
            },
        });
    }

    return events;
}

// ============================================
// MODO 3: CUSTOM
// Configurável: X dias trabalho, Y dias folga + distribuição custom
// ============================================

export function generateCustom(params: GenerateScheduleParams): ScheduleEvent[] {
    const {
        organization_id,
        vehicle_id,
        contract_id,
        driver_id,
        start_date,
        end_date,
        config,
    } = params;

    const {
        work_days = 3,
        rest_days = 1,
        owner_work_days = 4,
        driver_work_days = 2,
    } = config;

    const events: ScheduleEvent[] = [];
    const totalDays = daysBetween(start_date, end_date) + 1;
    const cycleLength = work_days + rest_days;
    const revenueCycleLength = owner_work_days + driver_work_days;

    let workDayCounter = 0;
    let revenueCounter = 0;

    for (let i = 0; i < totalDays; i++) {
        const currentDate = addDays(start_date, i);
        const positionInCycle = i % cycleLength;
        const isWorkDay = positionInCycle < work_days;

        let day_type: DayType;
        let revenue_to: RevenueTo;

        if (isWorkDay) {
            day_type = 'work';
            workDayCounter++;

            // Determinar receita baseado no ciclo personalizado
            if (revenueCounter < owner_work_days) {
                revenue_to = 'owner';
            } else {
                revenue_to = 'driver';
            }

            revenueCounter++;
            if (revenueCounter >= revenueCycleLength) {
                revenueCounter = 0;
            }
        } else {
            day_type = 'rest';
            revenue_to = 'none';
        }

        events.push({
            organization_id,
            vehicle_id,
            contract_id,
            date: currentDate,
            day_type,
            revenue_to,
            driver_id: revenue_to === 'driver' ? driver_id : undefined,
            source: 'auto',
            manual_override: false,
            meta: {
                scale_mode: 'custom',
                cycle_index: i,
                position_in_cycle: positionInCycle,
                work_day_number: workDayCounter,
                revenue_counter: revenueCounter,
            },
        });
    }

    return events;
}

// ============================================
// FUNÇÃO PRINCIPAL: GERAR ESCALA
// ============================================

export async function generateSchedule(params: GenerateScheduleParams): Promise<ScheduleEvent[]> {
    console.log('[scheduleGenerator] Generating schedule:', params);

    let events: ScheduleEvent[] = [];

    switch (params.scale_mode) {
        case 'weekly_fixed':
            events = generateWeeklyFixed(params);
            break;

        case 'custom':
            events = generateCustom(params);
            break;
        case 'manual':
            // Modo manual não gera eventos automaticamente
            return [];
        default:
            throw new Error(`Unknown scale mode: ${params.scale_mode}`);
    }

    console.log('[scheduleGenerator] Generated', events.length, 'events');
    return events;
}

// ============================================
// REGENERAR ESCALA (respeita overrides)
// ============================================

export async function regenerateSchedule(
    vehicle_id: string,
    start_date: string,
    end_date: string,
    deleteAuto = true
): Promise<{ success: boolean; error?: any }> {
    try {
        if (deleteAuto) {
            // Deletar apenas eventos automáticos (source='auto' AND manual_override=false)
            const { error: deleteError } = await supabase
                .from('schedule_events')
                .delete()
                .eq('vehicle_id', vehicle_id)
                .eq('source', 'auto')
                .eq('manual_override', false)
                .gte('date', start_date)
                .lte('date', end_date);

            if (deleteError) {
                console.error('[scheduleGenerator] Error deleting auto events:', deleteError);
                return { success: false, error: deleteError };
            }
        }

        return { success: true };
    } catch (error) {
        console.error('[scheduleGenerator] Error in regenerateSchedule:', error);
        return { success: false, error };
    }
}

// ============================================
// SALVAR EVENTOS NO SUPABASE
// ============================================

export async function saveScheduleEvents(events: ScheduleEvent[]): Promise<{ success: boolean; error?: any }> {
    try {
        const { error } = await supabase
            .from('schedule_events')
            .upsert(events, {
                onConflict: 'vehicle_id,date',
                ignoreDuplicates: false,
            });

        if (error) {
            console.error('[scheduleGenerator] Error saving events:', error);
            return { success: false, error };
        }

        console.log('[scheduleGenerator] Saved', events.length, 'events successfully');
        return { success: true };
    } catch (error) {
        console.error('[scheduleGenerator] Error in saveScheduleEvents:', error);
        return { success: false, error };
    }
}

// ============================================
// SALVAR REGRA DE ESCALA
// ============================================

export async function saveScheduleRule(rule: ScheduleRule): Promise<{ success: boolean; error?: any; data?: any }> {
    try {
        // Desativar regras antigas para o mesmo veículo
        await supabase
            .from('schedule_rules')
            .update({ active: false })
            .eq('vehicle_id', rule.vehicle_id)
            .eq('active', true);

        // Inserir nova regra
        const { data, error } = await supabase
            .from('schedule_rules')
            .insert(rule)
            .select()
            .single();

        if (error) {
            console.error('[scheduleGenerator] Error saving rule:', error);
            return { success: false, error };
        }

        console.log('[scheduleGenerator] Saved schedule rule:', data);
        return { success: true, data };
    } catch (error) {
        console.error('[scheduleGenerator] Error in saveScheduleRule:', error);
        return { success: false, error };
    }
}
