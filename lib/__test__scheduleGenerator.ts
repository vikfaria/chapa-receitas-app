/**
 * TESTE RÁPIDO: Custom Mode
 * 
 * Executar: npx tsx lib/__test__scheduleGenerator.ts
 */

import { generateCustom, GenerateScheduleParams } from './scheduleGenerator';

console.log('='.repeat(60));
console.log('TESTE: CUSTOM MODE - 15 DIAS');
console.log('='.repeat(60));
console.log('Padrão: 2 dias trabalho + 1 pausa (TT P TT P...)');
console.log('Receita: 5 dono + 2 motorista (só dias de trabalho)');
console.log('='.repeat(60));
console.log('');

const params: GenerateScheduleParams = {
    organization_id: 'test-org',
    vehicle_id: 'test-vehicle',
    driver_id: 'test-driver',
    scale_mode: 'custom',
    config: {
        work_days: 2,
        rest_days: 1,
        owner_work_days: 5,
        driver_work_days: 2,
    },
    start_date: '2025-01-01',
    end_date: '2025-01-15',
};

const events = generateCustom(params);

// Formatar saída
console.log('| Dia | Data       | Tipo   | Receita    | Work# | Meta');
console.log('|-----|------------|--------|------------|-------|------');

let workCounter = 0;
events.forEach((event, index) => {
    const day = index + 1;
    const { date, day_type, revenue_to, meta } = event;

    if (day_type === 'work') {
        workCounter++;
    }

    const workNum = day_type === 'work' ? workCounter : '-';
    const revenueDisplay = revenue_to === 'owner' ? 'owner' :
        revenue_to === 'driver' ? '**driver**' :
            'none';

    console.log(`| ${String(day).padStart(2)} | ${date} | ${day_type.padEnd(6)} | ${revenueDisplay.padEnd(10)} | ${String(workNum).padStart(5)} | ${JSON.stringify(meta)}`);
});

console.log('');
console.log('='.repeat(60));
console.log('RESUMO');
console.log('='.repeat(60));

const workDays = events.filter(e => e.day_type === 'work');
const restDays = events.filter(e => e.day_type === 'rest');
const ownerDays = events.filter(e => e.revenue_to === 'owner');
const driverDays = events.filter(e => e.revenue_to === 'driver');

console.log(`Total dias: ${events.length}`);
console.log(`Dias trabalho: ${workDays.length}`);
console.log(`Dias folga: ${restDays.length}`);
console.log(`Receita Dono: ${ownerDays.length} dias`);
console.log(`Receita Motorista: ${driverDays.length} dias`);
console.log('');

// Verificar ciclo
const expectedPattern = 'TT P TT P TT P TT P TT P';
const actualPattern = events.map(e => e.day_type === 'work' ? 'T' : 'P').join(' ');
console.log(`Padrão esperado: ${expectedPattern}`);
console.log(`Padrão real:     ${actualPattern}`);
console.log(`✓ Padrão correcto: ${actualPattern === expectedPattern}`);
console.log('');

// Verificar receita
const expectedRevenue = ['O', 'O', '-', 'O', 'O', '-', 'O', 'D', '-', 'D', 'O', '-', 'O', 'O', '-'];
const actualRevenue = events.map(e => {
    if (e.revenue_to === 'owner') return 'O';
    if (e.revenue_to === 'driver') return 'D';
    return '-';
});

console.log(`Receita esperada: ${expectedRevenue.join(' ')}`);
console.log(`Receita real:     ${actualRevenue.join(' ')}`);
console.log(`✓ Receita correcta: ${JSON.stringify(actualRevenue) === JSON.stringify(expectedRevenue)}`);
console.log('');
console.log('='.repeat(60));
