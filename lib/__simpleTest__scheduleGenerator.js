/**
 * TESTE SIMPLIFICADO: Cyclic 2/1
 * Executar: node lib/__simpleTest__scheduleGenerator.js
 */

// Helpers inline
function addDays(dateStr, days) {
    const date = new Date(dateStr + 'T00:00:00');
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
}

function daysBetween(start, end) {
    const startDate = new Date(start + 'T00:00:00');
    const endDate = new Date(end + 'T00:00:00');
    return Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
}

// Func generateCyclic2_1 simplificada
function generateCyclic2_1(params) {
    const {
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

    const events = [];
    const totalDays = daysBetween(start_date, end_date) + 1;
    const cycleLength = work_days + rest_days;

    let workDayCounter = 0;
    let revenueCounter = 0;

    for (let i = 0; i < totalDays; i++) {
        const currentDate = addDays(start_date, i);
        const positionInCycle = i % cycleLength;
        const isWorkDay = positionInCycle < work_days;

        let day_type;
        let revenue_to;

        if (isWorkDay) {
            day_type = 'work';
            workDayCounter++;

            if (revenueCounter < owner_work_count) {
                revenue_to = 'owner';
                revenueCounter++;
            } else {
                revenue_to = 'driver';
                revenueCounter++;

                if (revenueCounter >= (owner_work_count + driver_work_count)) {
                    revenueCounter = 0;
                }
            }
        } else {
            day_type = 'rest';
            revenue_to = 'none';
        }

        events.push({
            date: currentDate,
            day_type,
            revenue_to,
            meta: {
                work_day_number: workDayCounter,
                revenue_counter: revenueCounter,
            },
        });
    }

    return events;
}

// TESTE
console.log('='.repeat(60));
console.log('TESTE: CYCLIC 2/1 - 15 DIAS');
console.log('='.repeat(60));
console.log('Padrão: 2 dias trabalho + 1 pausa (TT P TT P...)');
console.log('Receita: 5 dono + 1 motorista (só dias de trabalho)');
console.log('='.repeat(60));
console.log('');

const params = {
    start_date: '2025-01-01',
    end_date: '2025-01-15',
    config: {
        work_days: 2,
        rest_days: 1,
        owner_work_count: 5,
        driver_work_count: 1,
    },
};

const events = generateCyclic2_1(params);

console.log('| Dia | Data       | Tipo   | Receita    | Work# |');
console.log('|-----|------------|--------|------------|-------|');

let workCounter = 0;
events.forEach((event, index) => {
    const day = index + 1;
    const { date, day_type, revenue_to } = event;

    if (day_type === 'work') {
        workCounter++;
    }

    const workNum = day_type === 'work' ? workCounter : '-';
    const revenueDisplay = revenue_to === 'owner' ? 'owner' :
        revenue_to === 'driver' ? '**driver**' :
            'none';

    console.log(`| ${String(day).padStart(2)} | ${date} | ${day_type.padEnd(6)} | ${revenueDisplay.padEnd(10)} | ${String(workNum).padStart(5)} |`);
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
const actualPattern = events.map(e => e.day_type === 'work' ? 'T' : 'P').join(' ');
const expectedPattern = 'T T P T T P T T P T T P T T P';
console.log(`Padrão esperado: ${expectedPattern}`);
console.log(`Padrão real:     ${actualPattern}`);
console.log(`✓ Padrão correcto: ${actualPattern === expectedPattern}`);
console.log('');

// Verificar receita (O=Owner, D=Driver, -=None)
const actualRevenue = events.map(e => {
    if (e.revenue_to === 'owner') return 'O';
    if (e.revenue_to === 'driver') return 'D';
    return '-';
});
const expectedRevenue = ['O', 'O', '-', 'O', 'O', '-', 'O', 'D', '-', 'O', 'O', '-', 'O', 'O', '-'];

console.log(`Receita esperada: ${expectedRevenue.join(' ')}`);
console.log(`Receita real:     ${actualRevenue.join(' ')}`);
console.log(`✓ Receita correcta: ${JSON.stringify(actualRevenue) === JSON.stringify(expectedRevenue)}`);
console.log('');
console.log('='.repeat(60));
