import { View, Text, ScrollView, Pressable, Modal, TextInput, Alert } from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useEffect } from 'react';
import { ScaleMode } from '@/lib/scheduleGenerator';

interface Contract {
    id: string;
    vehicle_id: string;
    driver_id: string;
    vehicle?: { plate: string };
    driver?: { name: string };
}

interface ScheduleConfigModalProps {
    visible: boolean;
    onClose: () => void;
    contract?: Contract;
    onGenerate: (config: ScheduleConfig) => void;
    onReset?: () => void;
}

interface ScheduleConfig {
    scale_mode: ScaleMode;
    config: Record<string, any>;
    days_to_generate: number;
    start_date: string;
}

export default function ScheduleConfigModal({ visible, onClose, contract, onGenerate, onReset }: ScheduleConfigModalProps) {
    const [selectedMode, setSelectedMode] = useState<ScaleMode>('weekly_fixed');
    const [daysToGenerate, setDaysToGenerate] = useState('90');
    const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);

    // Config para weekly_fixed
    const [restDay, setRestDay] = useState('0'); // Domingo
    const [driverDay, setDriverDay] = useState('6'); // Sábado



    // Config para custom
    const [customWorkDays, setCustomWorkDays] = useState('3');
    const [customRestDays, setCustomRestDays] = useState('1');
    const [customOwnerDays, setCustomOwnerDays] = useState('4');
    const [customDriverDays, setCustomDriverDays] = useState('2');

    // Validation errors for custom mode
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Validate custom config
    const validateCustomConfig = () => {
        const wd = parseInt(customWorkDays);
        const rd = parseInt(customRestDays);
        const od = parseInt(customOwnerDays);
        const dd = parseInt(customDriverDays);

        const errors: string[] = [];

        // Only validate if field has content
        if (customWorkDays && (isNaN(wd) || wd <= 0)) {
            errors.push('Dias de trabalho deve ser um número maior que 0');
        }
        if (customRestDays && (isNaN(rd) || rd < 0)) {
            errors.push('Dias de folga deve ser um número 0 ou maior');
        }
        if (customOwnerDays && (isNaN(od) || od <= 0)) {
            errors.push('Dias do dono deve ser um número maior que 0');
        }
        if (customDriverDays && (isNaN(dd) || dd < 0)) {
            errors.push('Dias do motorista deve ser um número 0 ou maior');
        }

        setValidationErrors(errors);
        return errors.length === 0;
    };

    // Generate pattern preview for custom mode
    const generatePatternPreview = () => {
        const wd = parseInt(customWorkDays) || 0;
        const rd = parseInt(customRestDays) || 0;
        const od = parseInt(customOwnerDays) || 0;
        const dd = parseInt(customDriverDays) || 0;

        if (wd <= 0) return [];

        const pattern: Array<{ type: 'owner' | 'driver' | 'rest'; label: string; color: string }> = [];
        const cycleLength = wd + rd;
        let revenueCounter = 0;
        const revenueCycleLength = od + dd;

        // Generate first 12 days as preview
        for (let i = 0; i < Math.min(12, cycleLength * 3); i++) {
            const positionInCycle = i % cycleLength;
            const isWorkDay = positionInCycle < wd;

            if (isWorkDay) {
                const isOwner = revenueCounter < od;
                pattern.push({
                    type: isOwner ? 'owner' : 'driver',
                    label: isOwner ? 'D' : 'M',
                    color: isOwner ? '#22c55e' : '#8b5cf6',
                });
                revenueCounter++;
                if (revenueCounter >= revenueCycleLength) {
                    revenueCounter = 0;
                }
            } else {
                pattern.push({
                    type: 'rest',
                    label: 'F',
                    color: '#f59e0b',
                });
            }
        }

        return pattern;
    };

    // Clear validation errors when mode changes or modal closes
    useEffect(() => {
        if (selectedMode !== 'custom' || !visible) {
            setValidationErrors([]);
        }
    }, [selectedMode, visible]);

    const SCALE_MODES = [
        {
            id: 'weekly_fixed' as ScaleMode,
            label: 'Semanal Fixa',
            icon: 'calendar',
            description: 'Seg-Sex dono, Sáb motorista, Dom folga',
        },

        {
            id: 'custom' as ScaleMode,
            label: 'Personalizada',
            icon: 'cog',
            description: 'Configurar trabalho, folga e receita',
        },
    ];

    const WEEK_DAYS = [
        { value: '0', label: 'Domingo' },
        { value: '1', label: 'Segunda' },
        { value: '2', label: 'Terça' },
        { value: '3', label: 'Quarta' },
        { value: '4', label: 'Quinta' },
        { value: '5', label: 'Sexta' },
        { value: '6', label: 'Sábado' },
    ];

    const handleGenerate = () => {
        // Validate custom mode before generating
        if (selectedMode === 'custom' && !validateCustomConfig()) {
            return; // Don't generate if validation fails
        }

        let config: Record<string, any> = {};

        switch (selectedMode) {
            case 'weekly_fixed':
                config = {
                    rest_day: parseInt(restDay),
                    driver_day: parseInt(driverDay),
                    owner_days: [1, 2, 3, 4, 5].filter(d => d !== parseInt(restDay) && d !== parseInt(driverDay)),
                };
                break;

            case 'custom':
                config = {
                    work_days: parseInt(customWorkDays),
                    rest_days: parseInt(customRestDays),
                    owner_work_days: parseInt(customOwnerDays),
                    driver_work_days: parseInt(customDriverDays),
                };
                break;
        }

        onGenerate({
            scale_mode: selectedMode,
            config,
            days_to_generate: parseInt(daysToGenerate),
            start_date: startDate,
        });
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{
                    backgroundColor: '#ffffff',
                    borderTopLeftRadius: 20,
                    borderTopRightRadius: 20,
                    maxHeight: '85%',
                }}>
                    {/* Header */}
                    <View style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: 16,
                        borderBottomWidth: 1,
                        borderBottomColor: '#e5e7eb',
                    }}>
                        <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>
                            Configurar Escala
                        </Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    <ScrollView style={{ padding: 16 }}>
                        {/* Info contrato */}
                        {contract && (
                            <View style={{
                                backgroundColor: '#f3f4f6',
                                padding: 12,
                                borderRadius: 8,
                                marginBottom: 16,
                            }}>
                                <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Contrato</Text>
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#111827' }}>
                                    {contract.vehicle?.plate} - {contract.driver?.name}
                                </Text>
                            </View>
                        )}

                        {/* Selector de modo */}
                        <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 }}>
                            Modo de Escala
                        </Text>
                        <View style={{ gap: 8, marginBottom: 16 }}>
                            {SCALE_MODES.map(mode => (
                                <Pressable
                                    key={mode.id}
                                    onPress={() => setSelectedMode(mode.id)}
                                    style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        padding: 12,
                                        backgroundColor: selectedMode === mode.id ? '#f0fdf4' : '#ffffff',
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: selectedMode === mode.id ? '#22c55e' : '#e5e7eb',
                                    }}
                                >
                                    <FontAwesome
                                        name={mode.icon as any}
                                        size={20}
                                        color={selectedMode === mode.id ? '#22c55e' : '#6b7280'}
                                        style={{ marginRight: 12 }}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={{
                                            fontSize: 14,
                                            fontWeight: '600',
                                            color: selectedMode === mode.id ? '#166534' : '#374151',
                                        }}>
                                            {mode.label}
                                        </Text>
                                        <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                                            {mode.description}
                                        </Text>
                                    </View>
                                    {selectedMode === mode.id && (
                                        <FontAwesome name="check-circle" size={20} color="#22c55e" />
                                    )}
                                </Pressable>
                            ))}
                        </View>

                        {/* Configuração específica do modo */}
                        <View style={{
                            backgroundColor: '#f9fafb',
                            padding: 16,
                            borderRadius: 8,
                            marginBottom: 16,
                        }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 }}>
                                Configuração
                            </Text>

                            {selectedMode === 'weekly_fixed' && (
                                <View style={{ gap: 16 }}>
                                    {/* Section: Dia de Folga */}
                                    <View>
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                            ☕ Dia de Folga
                                        </Text>
                                        <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                                            Selecione o dia da semana sem trabalho
                                        </Text>
                                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                                            {WEEK_DAYS.map(day => (
                                                <Pressable
                                                    key={day.value}
                                                    onPress={() => setRestDay(day.value)}
                                                    style={{
                                                        paddingVertical: 8,
                                                        paddingHorizontal: 12,
                                                        borderRadius: 6,
                                                        backgroundColor: restDay === day.value ? '#fef3c7' : '#ffffff',
                                                        borderWidth: 1,
                                                        borderColor: restDay === day.value ? '#f59e0b' : '#e5e7eb',
                                                    }}
                                                >
                                                    <Text style={{ fontSize: 12, fontWeight: restDay === day.value ? '600' : '400', color: restDay === day.value ? '#92400e' : '#374151' }}>
                                                        {day.label}
                                                    </Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                    </View>

                                    {/* Section: Dia do Motorista */}
                                    <View>
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                            👤 Dia do Motorista
                                        </Text>
                                        <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                                            Dia em que a receita vai para o motorista
                                        </Text>
                                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                                            {WEEK_DAYS.map(day => (
                                                <Pressable
                                                    key={day.value}
                                                    onPress={() => setDriverDay(day.value)}
                                                    style={{
                                                        paddingVertical: 8,
                                                        paddingHorizontal: 12,
                                                        borderRadius: 6,
                                                        backgroundColor: driverDay === day.value ? '#ede9fe' : '#ffffff',
                                                        borderWidth: 1,
                                                        borderColor: driverDay === day.value ? '#8b5cf6' : '#e5e7eb',
                                                    }}
                                                >
                                                    <Text style={{ fontSize: 12, fontWeight: driverDay === day.value ? '600' : '400', color: driverDay === day.value ? '#6b21a8' : '#374151' }}>
                                                        {day.label}
                                                    </Text>
                                                </Pressable>
                                            ))}
                                        </View>
                                    </View>

                                    {/* Section: Dias do Dono (calculated) */}
                                    <View>
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                            💼 Dias do Dono
                                        </Text>
                                        <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                                            Dias restantes em que a receita vai para o dono
                                        </Text>
                                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                                            {WEEK_DAYS.map(day => {
                                                const isOwnerDay = day.value !== restDay && day.value !== driverDay;
                                                return (
                                                    <View
                                                        key={day.value}
                                                        style={{
                                                            paddingVertical: 8,
                                                            paddingHorizontal: 12,
                                                            borderRadius: 6,
                                                            backgroundColor: isOwnerDay ? '#dcfce7' : '#f3f4f6',
                                                            borderWidth: 1,
                                                            borderColor: isOwnerDay ? '#22c55e' : '#e5e7eb',
                                                        }}
                                                    >
                                                        <Text style={{ fontSize: 12, fontWeight: isOwnerDay ? '600' : '400', color: isOwnerDay ? '#166534' : '#9ca3af' }}>
                                                            {day.label}
                                                        </Text>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    </View>

                                    {/* Pattern Preview */}
                                    <View style={{
                                        backgroundColor: '#f9fafb',
                                        padding: 12,
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: '#e5e7eb',
                                    }}>
                                        <Text style={{ fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                            👀 Preview Semanal
                                        </Text>
                                        <View style={{ flexDirection: 'row', gap: 4 }}>
                                            {WEEK_DAYS.map(day => {
                                                const isDayOff = day.value === restDay;
                                                const isDriverDay = day.value === driverDay;
                                                const isOwnerDay = !isDayOff && !isDriverDay;

                                                let bgColor = '#f3f4f6';
                                                let borderColor = '#e5e7eb';
                                                let textColor = '#6b7280';
                                                let label = '?';

                                                if (isDayOff) {
                                                    bgColor = '#fef3c720';
                                                    borderColor = '#f59e0b';
                                                    textColor = '#f59e0b';
                                                    label = 'F';
                                                } else if (isDriverDay) {
                                                    bgColor = '#ede9fe20';
                                                    borderColor = '#8b5cf6';
                                                    textColor = '#8b5cf6';
                                                    label = 'M';
                                                } else if (isOwnerDay) {
                                                    bgColor = '#dcfce720';
                                                    borderColor = '#22c55e';
                                                    textColor = '#22c55e';
                                                    label = 'D';
                                                }

                                                return (
                                                    <View
                                                        key={day.value}
                                                        style={{
                                                            flex: 1,
                                                            aspectRatio: 1,
                                                            backgroundColor: bgColor,
                                                            borderRadius: 6,
                                                            borderWidth: 1,
                                                            borderColor: borderColor,
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                        }}
                                                    >
                                                        <Text style={{ fontSize: 10, fontWeight: '600', color: textColor }}>
                                                            {label}
                                                        </Text>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                        <View style={{ marginTop: 8, gap: 4 }}>
                                            <Text style={{ fontSize: 10, color: '#22c55e' }}>D = Trabalho Dono</Text>
                                            <Text style={{ fontSize: 10, color: '#8b5cf6' }}>M = Trabalho Motorista</Text>
                                            <Text style={{ fontSize: 10, color: '#f59e0b' }}>F = Folga</Text>
                                        </View>
                                    </View>
                                </View>
                            )}



                            {selectedMode === 'custom' && (
                                <View style={{ gap: 16 }}>
                                    {/* Section: Padrão de Trabalho/Folga */}
                                    <View>
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                            📅 Padrão de Trabalho/Folga
                                        </Text>
                                        <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                                            Define quantos dias consecutivos de trabalho seguidos de folga
                                        </Text>
                                        <View style={{ flexDirection: 'row', gap: 8 }}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Dias Trabalho</Text>
                                                <TextInput
                                                    value={customWorkDays}
                                                    onChangeText={(text) => {
                                                        setCustomWorkDays(text);
                                                        if (selectedMode === 'custom') {
                                                            setTimeout(() => validateCustomConfig(), 100);
                                                        }
                                                    }}
                                                    keyboardType="numeric"
                                                    style={{
                                                        backgroundColor: '#ffffff',
                                                        padding: 8,
                                                        borderRadius: 6,
                                                        borderWidth: 1,
                                                        borderColor: validationErrors.some(e => e.includes('trabalho')) ? '#ef4444' : '#e5e7eb',
                                                    }}
                                                />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Dias Folga</Text>
                                                <TextInput
                                                    value={customRestDays}
                                                    onChangeText={(text) => {
                                                        setCustomRestDays(text);
                                                        if (selectedMode === 'custom') {
                                                            setTimeout(() => validateCustomConfig(), 100);
                                                        }
                                                    }}
                                                    keyboardType="numeric"
                                                    style={{
                                                        backgroundColor: '#ffffff',
                                                        padding: 8,
                                                        borderRadius: 6,
                                                        borderWidth: 1,
                                                        borderColor: validationErrors.some(e => e.includes('folga')) ? '#ef4444' : '#e5e7eb',
                                                    }}
                                                />
                                            </View>
                                        </View>
                                        <Text style={{ fontSize: 10, color: '#6b7280', marginTop: 4 }}>
                                            Ex: 3 trabalho + 1 folga = ciclo de 4 dias (TTT-F-TTT-F...)
                                        </Text>
                                    </View>

                                    {/* Section: Distribuição de Receita */}
                                    <View>
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                            💰 Distribuição de Receita
                                        </Text>
                                        <Text style={{ fontSize: 11, color: '#6b7280', marginBottom: 8 }}>
                                            Define quantos dias de trabalho são do dono vs motorista
                                        </Text>
                                        <View style={{ flexDirection: 'row', gap: 8 }}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Dias do Dono</Text>
                                                <TextInput
                                                    value={customOwnerDays}
                                                    onChangeText={(text) => {
                                                        setCustomOwnerDays(text);
                                                        if (selectedMode === 'custom') {
                                                            setTimeout(() => validateCustomConfig(), 100);
                                                        }
                                                    }}
                                                    keyboardType="numeric"
                                                    style={{
                                                        backgroundColor: '#ffffff',
                                                        padding: 8,
                                                        borderRadius: 6,
                                                        borderWidth: 1,
                                                        borderColor: validationErrors.some(e => e.includes('dono')) ? '#ef4444' : '#e5e7eb',
                                                    }}
                                                />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Dias do Motorista</Text>
                                                <TextInput
                                                    value={customDriverDays}
                                                    onChangeText={(text) => {
                                                        setCustomDriverDays(text);
                                                        if (selectedMode === 'custom') {
                                                            setTimeout(() => validateCustomConfig(), 100);
                                                        }
                                                    }}
                                                    keyboardType="numeric"
                                                    style={{
                                                        backgroundColor: '#ffffff',
                                                        padding: 8,
                                                        borderRadius: 6,
                                                        borderWidth: 1,
                                                        borderColor: validationErrors.some(e => e.includes('motorista')) ? '#ef4444' : '#e5e7eb',
                                                    }}
                                                />
                                            </View>
                                        </View>
                                        <Text style={{ fontSize: 10, color: '#6b7280', marginTop: 4 }}>
                                            Ex: 4 dono + 2 motorista = 6 dias de trabalho por ciclo
                                        </Text>
                                    </View>

                                    {/* Validation Errors */}
                                    {validationErrors.length > 0 && (
                                        <View style={{
                                            backgroundColor: '#fee2e2',
                                            padding: 12,
                                            borderRadius: 8,
                                            borderWidth: 1,
                                            borderColor: '#fecaca',
                                        }}>
                                            {validationErrors.map((error, idx) => (
                                                <Text key={idx} style={{ fontSize: 11, color: '#dc2626', marginBottom: idx < validationErrors.length - 1 ? 4 : 0 }}>
                                                    • {error}
                                                </Text>
                                            ))}
                                        </View>
                                    )}

                                    {/* Pattern Preview */}
                                    {validationErrors.length === 0 && generatePatternPreview().length > 0 && (
                                        <View style={{
                                            backgroundColor: '#f9fafb',
                                            padding: 12,
                                            borderRadius: 8,
                                            borderWidth: 1,
                                            borderColor: '#e5e7eb',
                                        }}>
                                            <Text style={{ fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                                👀 Preview do Padrão (primeiros 12 dias)
                                            </Text>
                                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
                                                {generatePatternPreview().map((day, idx) => (
                                                    <View
                                                        key={idx}
                                                        style={{
                                                            width: 32,
                                                            height: 32,
                                                            backgroundColor: day.color + '20',
                                                            borderRadius: 6,
                                                            borderWidth: 1,
                                                            borderColor: day.color,
                                                            justifyContent: 'center',
                                                            alignItems: 'center',
                                                        }}
                                                    >
                                                        <Text style={{ fontSize: 12, fontWeight: '600', color: day.color }}>
                                                            {day.label}
                                                        </Text>
                                                    </View>
                                                ))}
                                            </View>
                                            <View style={{ marginTop: 8, gap: 4 }}>
                                                <Text style={{ fontSize: 10, color: '#22c55e' }}>D = Trabalho Dono</Text>
                                                <Text style={{ fontSize: 10, color: '#8b5cf6' }}>M = Trabalho Motorista</Text>
                                                <Text style={{ fontSize: 10, color: '#f59e0b' }}>F = Folga</Text>
                                            </View>
                                        </View>
                                    )}
                                </View>
                            )}
                        </View>

                        {/* Data de início */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                Iniciar a partir de
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <Pressable
                                    onPress={() => setShowDatePicker(true)}
                                    style={{
                                        flex: 1,
                                        backgroundColor: '#ffffff',
                                        padding: 12,
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: '#e5e7eb',
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                    }}
                                >
                                    <Text style={{ fontSize: 14, color: startDate ? '#111827' : '#9ca3af' }}>
                                        {startDate || 'Selecione a data'}
                                    </Text>
                                    <FontAwesome name="calendar" size={16} color="#6b7280" />
                                </Pressable>
                                <Pressable
                                    onPress={() => setStartDate(new Date().toISOString().split('T')[0])}
                                    style={{
                                        paddingHorizontal: 16,
                                        paddingVertical: 12,
                                        backgroundColor: '#f3f4f6',
                                        borderRadius: 8,
                                        borderWidth: 1,
                                        borderColor: '#e5e7eb',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <Text style={{ fontSize: 14, color: '#374151' }}>Hoje</Text>
                                </Pressable>
                            </View>

                            {/* Calendar Modal */}
                            <Modal visible={showDatePicker} animationType="slide" transparent>
                                <View style={{
                                    flex: 1,
                                    backgroundColor: 'rgba(0,0,0,0.5)',
                                    justifyContent: 'center',
                                    padding: 20,
                                }}>
                                    <View style={{
                                        backgroundColor: '#ffffff',
                                        borderRadius: 16,
                                        padding: 20,
                                        maxHeight: '80%',
                                    }}>
                                        {/* Header */}
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                            <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>
                                                Selecionar Data
                                            </Text>
                                            <Pressable onPress={() => setShowDatePicker(false)}>
                                                <FontAwesome name="times" size={24} color="#6b7280" />
                                            </Pressable>
                                        </View>

                                        {/* Month/Year Navigator */}
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                            <Pressable
                                                onPress={() => {
                                                    const current = startDate ? new Date(startDate) : new Date();
                                                    current.setMonth(current.getMonth() - 1);
                                                    setStartDate(current.toISOString().split('T')[0]);
                                                }}
                                                style={{ padding: 8 }}
                                            >
                                                <FontAwesome name="chevron-left" size={16} color="#6b7280" />
                                            </Pressable>
                                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                                                {startDate ? new Date(startDate).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' }) : new Date().toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })}
                                            </Text>
                                            <Pressable
                                                onPress={() => {
                                                    const current = startDate ? new Date(startDate) : new Date();
                                                    current.setMonth(current.getMonth() + 1);
                                                    setStartDate(current.toISOString().split('T')[0]);
                                                }}
                                                style={{ padding: 8 }}
                                            >
                                                <FontAwesome name="chevron-right" size={16} color="#6b7280" />
                                            </Pressable>
                                        </View>

                                        {/* Weekday headers */}
                                        <View style={{ flexDirection: 'row', marginBottom: 8 }}>
                                            {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, i) => (
                                                <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                                                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#6b7280' }}>{day}</Text>
                                                </View>
                                            ))}
                                        </View>

                                        {/* Calendar Grid */}
                                        <ScrollView style={{ maxHeight: 300 }}>
                                            {(() => {
                                                const baseDate = startDate ? new Date(startDate) : new Date();
                                                const year = baseDate.getFullYear();
                                                const month = baseDate.getMonth();
                                                const firstDay = new Date(year, month, 1);
                                                const lastDay = new Date(year, month + 1, 0);
                                                const daysInMonth = lastDay.getDate();
                                                const startingDayOfWeek = firstDay.getDay();

                                                const weeks = [];
                                                let days = [];

                                                // Empty cells before first day
                                                for (let i = 0; i < startingDayOfWeek; i++) {
                                                    days.push(<View key={`empty-${i}`} style={{ flex: 1 }} />);
                                                }

                                                // Days of the month
                                                for (let day = 1; day <= daysInMonth; day++) {
                                                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                                    const isSelected = dateStr === startDate;
                                                    const isToday = dateStr === new Date().toISOString().split('T')[0];

                                                    days.push(
                                                        <Pressable
                                                            key={day}
                                                            onPress={() => {
                                                                setStartDate(dateStr);
                                                                setShowDatePicker(false);
                                                            }}
                                                            style={{
                                                                flex: 1,
                                                                aspectRatio: 1,
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                margin: 2,
                                                                borderRadius: 8,
                                                                backgroundColor: isSelected ? '#22c55e' : isToday ? '#dcfce7' : 'transparent',
                                                            }}
                                                        >
                                                            <Text style={{
                                                                fontSize: 14,
                                                                fontWeight: isSelected || isToday ? '600' : '400',
                                                                color: isSelected ? '#ffffff' : isToday ? '#16a34a' : '#111827',
                                                            }}>
                                                                {day}
                                                            </Text>
                                                        </Pressable>
                                                    );

                                                    if (days.length === 7) {
                                                        weeks.push(
                                                            <View key={`week-${weeks.length}`} style={{ flexDirection: 'row' }}>
                                                                {days}
                                                            </View>
                                                        );
                                                        days = [];
                                                    }
                                                }

                                                // Add remaining days if any
                                                if (days.length > 0) {
                                                    while (days.length < 7) {
                                                        days.push(<View key={`empty-end-${days.length}`} style={{ flex: 1 }} />);
                                                    }
                                                    weeks.push(
                                                        <View key={`week-${weeks.length}`} style={{ flexDirection: 'row' }}>
                                                            {days}
                                                        </View>
                                                    );
                                                }

                                                return weeks;
                                            })()}
                                        </ScrollView>

                                        {/* Actions */}
                                        <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
                                            <Pressable
                                                onPress={() => setShowDatePicker(false)}
                                                style={{
                                                    flex: 1,
                                                    padding: 12,
                                                    borderRadius: 8,
                                                    backgroundColor: '#f3f4f6',
                                                    alignItems: 'center',
                                                }}
                                            >
                                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151' }}>Cancelar</Text>
                                            </Pressable>
                                            <Pressable
                                                onPress={() => {
                                                    setStartDate(new Date().toISOString().split('T')[0]);
                                                    setShowDatePicker(false);
                                                }}
                                                style={{
                                                    flex: 1,
                                                    padding: 12,
                                                    borderRadius: 8,
                                                    backgroundColor: '#22c55e',
                                                    alignItems: 'center',
                                                }}
                                            >
                                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#ffffff' }}>Hoje</Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                </View>
                            </Modal>
                        </View>

                        {/* Dias a gerar */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 }}>
                                Gerar próximos
                            </Text>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {['30', '60', '90', '180'].map(days => (
                                    <Pressable
                                        key={days}
                                        onPress={() => setDaysToGenerate(days)}
                                        style={{
                                            flex: 1,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            backgroundColor: daysToGenerate === days ? '#22c55e' : '#ffffff',
                                            borderWidth: 1,
                                            borderColor: daysToGenerate === days ? '#22c55e' : '#e5e7eb',
                                            alignItems: 'center',
                                        }}
                                    >
                                        <Text style={{
                                            fontSize: 14,
                                            fontWeight: '600',
                                            color: daysToGenerate === days ? '#ffffff' : '#374151',
                                        }}>
                                            {days} dias
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </View>
                    </ScrollView>

                    {/* Footer buttons */}
                    <View style={{
                        gap: 12,
                        padding: 16,
                        borderTopWidth: 1,
                        borderTopColor: '#e5e7eb',
                    }}>
                        {/* Reset button */}
                        {onReset && (
                            <Pressable
                                onPress={() => {
                                    Alert.alert(
                                        'Limpar Escala',
                                        'Isto vai apagar todos os eventos de escala configurados para este contrato. Tens a certeza?',
                                        [
                                            { text: 'Cancelar', style: 'cancel' },
                                            {
                                                text: 'Limpar',
                                                style: 'destructive',
                                                onPress: onReset,
                                            },
                                        ]
                                    );
                                }}
                                style={{
                                    paddingVertical: 14,
                                    backgroundColor: '#fee2e2',
                                    borderRadius: 8,
                                    alignItems: 'center',
                                    borderWidth: 1,
                                    borderColor: '#fecaca',
                                }}
                            >
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <FontAwesome name="trash" size={14} color="#dc2626" style={{ marginRight: 8 }} />
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#dc2626' }}>Limpar Escala</Text>
                                </View>
                            </Pressable>
                        )}
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <Pressable
                                onPress={onClose}
                                style={{
                                    flex: 1,
                                    paddingVertical: 14,
                                    backgroundColor: '#f3f4f6',
                                    borderRadius: 8,
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#374151' }}>Cancelar</Text>
                            </Pressable>
                            <Pressable
                                onPress={handleGenerate}
                                style={{
                                    flex: 1,
                                    paddingVertical: 14,
                                    backgroundColor: '#22c55e',
                                    borderRadius: 8,
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ fontSize: 14, fontWeight: '600', color: '#ffffff' }}>Gerar Escala</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
