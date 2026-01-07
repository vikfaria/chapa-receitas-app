import { View, Text, ScrollView, Pressable, TextInput, Modal, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useMemo, useEffect } from 'react';
import { useVehicles, useDrivers, useContracts, useRoutes } from '@/lib/hooks';
import { Vehicle, Driver, Route } from '@/lib/supabase';

type TabType = 'viaturas' | 'motoristas' | 'acordos' | 'rotas';

function StatusBadge({ status }: { status: string }) {
    const config = {
        active: { bg: '#dcfce7', text: '#166534', label: 'Activo' },
        maintenance: { bg: '#fef3c7', text: '#92400e', label: 'Manutenção' },
        paused: { bg: '#f3f4f6', text: '#6b7280', label: 'Pausado' },
        inactive: { bg: '#fee2e2', text: '#991b1b', label: 'Inactivo' },
    }[status] || { bg: '#f3f4f6', text: '#6b7280', label: status };

    return (
        <View style={{ backgroundColor: config.bg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }}>
            <Text style={{ color: config.text, fontSize: 12, fontWeight: '500' }}>{config.label}</Text>
        </View>
    );
}

// Modal para adicionar/editar viatura
function VehicleModal({
    visible,
    onClose,
    onSave,
    initialData,
}: {
    visible: boolean;
    onClose: () => void;
    onSave: (vehicle: { id?: string; plate: string; model: string; notes?: string }) => Promise<void>;
    initialData?: Vehicle;
}) {
    const [plate, setPlate] = useState('');
    const [model, setModel] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const isEditing = !!initialData;

    // Populate fields when editing
    useEffect(() => {
        if (initialData) {
            setPlate(initialData.plate || '');
            setModel(initialData.model || '');
            setNotes(initialData.notes || '');
        } else {
            setPlate('');
            setModel('');
            setNotes('');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!plate.trim() || !model.trim()) {
            Alert.alert('Erro', 'Matrícula e modelo são obrigatórios');
            return;
        }
        setLoading(true);
        await onSave({
            id: initialData?.id,
            plate: plate.toUpperCase(),
            model,
            notes: notes || undefined,
        });
        setLoading(false);
        if (!isEditing) {
            setPlate('');
            setModel('');
            setNotes('');
        }
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{isEditing ? 'Editar Viatura' : 'Nova Viatura'}</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Matrícula *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="ABC-123M"
                            value={plate}
                            onChangeText={setPlate}
                            autoCapitalize="characters"
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Modelo *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="Toyota Hiace"
                            value={model}
                            onChangeText={setModel}
                        />
                    </View>

                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Notas</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16, minHeight: 60 }}
                            placeholder="Observações adicionais..."
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                        />
                    </View>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: pressed || loading ? '#16a34a' : '#22c55e',
                            borderRadius: 12,
                            padding: 16,
                            alignItems: 'center',
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{isEditing ? 'Actualizar' : 'Guardar'}</Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

// Modal para adicionar/editar motorista
function DriverModal({
    visible,
    onClose,
    onSave,
    initialData,
}: {
    visible: boolean;
    onClose: () => void;
    onSave: (driver: { id?: string; name: string; phone?: string; license_number?: string }) => Promise<void>;
    initialData?: Driver;
}) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [license, setLicense] = useState('');
    const [loading, setLoading] = useState(false);
    const isEditing = !!initialData;

    // Populate fields when editing
    useEffect(() => {
        if (initialData) {
            setName(initialData.name || '');
            setPhone(initialData.phone || '');
            setLicense(initialData.license_number || '');
        } else {
            setName('');
            setPhone('');
            setLicense('');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!name.trim()) {
            Alert.alert('Erro', 'Nome é obrigatório');
            return;
        }
        setLoading(true);
        await onSave({
            id: initialData?.id,
            name,
            phone: phone || undefined,
            license_number: license || undefined,
        });
        setLoading(false);
        if (!isEditing) {
            setName('');
            setPhone('');
            setLicense('');
        }
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{isEditing ? 'Editar Motorista' : 'Novo Motorista'}</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Nome completo *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="João Silva"
                            value={name}
                            onChangeText={setName}
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Telefone</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="+258 84 123 4567"
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                        />
                    </View>

                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Nº Carta de Condução</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="123456789A"
                            value={license}
                            onChangeText={setLicense}
                        />
                    </View>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: pressed || loading ? '#16a34a' : '#22c55e',
                            borderRadius: 12,
                            padding: 16,
                            alignItems: 'center',
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{isEditing ? 'Actualizar' : 'Guardar'}</Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

// Modal para adicionar/editar acordo
function ContractModal({
    visible,
    onClose,
    onSave,
    vehicles,
    drivers,
    routes,
    initialData,
}: {
    visible: boolean;
    onClose: () => void;
    onSave: (contract: { id?: string; vehicle_id: string; driver_id: string; daily_value: number; route_id?: string }) => Promise<void>;
    vehicles: Vehicle[];
    drivers: Driver[];
    routes: Route[];
    initialData?: any;
}) {
    const [selectedVehicle, setSelectedVehicle] = useState<string>('');
    const [selectedDriver, setSelectedDriver] = useState<string>('');
    const [selectedRoute, setSelectedRoute] = useState<string>('');
    const [dailyValue, setDailyValue] = useState('');
    const [loading, setLoading] = useState(false);
    const isEditing = !!initialData;

    // Populate fields when editing
    useEffect(() => {
        if (initialData) {
            setSelectedVehicle(initialData.vehicle_id || '');
            setSelectedDriver(initialData.driver_id || '');
            setSelectedRoute(initialData.route_id || '');
            setDailyValue(initialData.daily_value?.toString() || '');
        } else {
            setSelectedVehicle('');
            setSelectedDriver('');
            setSelectedRoute('');
            setDailyValue('');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!selectedVehicle || !selectedDriver || !dailyValue) {
            Alert.alert('Erro', 'Preencha todos os campos obrigatorios');
            return;
        }
        setLoading(true);
        await onSave({
            id: initialData?.id,
            vehicle_id: selectedVehicle,
            driver_id: selectedDriver,
            daily_value: parseFloat(dailyValue),
            route_id: selectedRoute || undefined,
        });
        setLoading(false);
        if (!isEditing) {
            setSelectedVehicle('');
            setSelectedDriver('');
            setSelectedRoute('');
            setDailyValue('');
        }
        onClose();
    };

    // Filter only active routes
    const activeRoutes = routes.filter(r => r.active);

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, maxHeight: '85%' }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{isEditing ? 'Editar Acordo' : 'Novo Acordo'}</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {/* Selecção de Viatura */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Viatura *</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {vehicles.map(v => (
                                    <Pressable
                                        key={v.id}
                                        onPress={() => setSelectedVehicle(v.id)}
                                        style={{
                                            backgroundColor: selectedVehicle === v.id ? '#22c55e' : '#f3f4f6',
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            marginRight: 8,
                                        }}
                                    >
                                        <Text style={{ color: selectedVehicle === v.id ? '#fff' : '#374151', fontWeight: '500' }}>
                                            🚗 {v.plate}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>
                            {vehicles.length === 0 && (
                                <Text style={{ color: '#9ca3af', fontStyle: 'italic' }}>Adiciona uma viatura primeiro</Text>
                            )}
                        </View>

                        {/* Selecção de Motorista */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Motorista *</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {drivers.map(d => (
                                    <Pressable
                                        key={d.id}
                                        onPress={() => setSelectedDriver(d.id)}
                                        style={{
                                            backgroundColor: selectedDriver === d.id ? '#22c55e' : '#f3f4f6',
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            marginRight: 8,
                                        }}
                                    >
                                        <Text style={{ color: selectedDriver === d.id ? '#fff' : '#374151', fontWeight: '500' }}>
                                            👤 {d.name}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>
                            {drivers.length === 0 && (
                                <Text style={{ color: '#9ca3af', fontStyle: 'italic' }}>Adiciona um motorista primeiro</Text>
                            )}
                        </View>

                        {/* Selecção de Rota (opcional) */}
                        <View style={{ marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 }}>Rota (opcional)</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                {activeRoutes.map(r => (
                                    <Pressable
                                        key={r.id}
                                        onPress={() => setSelectedRoute(selectedRoute === r.id ? '' : r.id)}
                                        style={{
                                            backgroundColor: selectedRoute === r.id ? '#3b82f6' : '#f3f4f6',
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            marginRight: 8,
                                        }}
                                    >
                                        <Text style={{ color: selectedRoute === r.id ? '#fff' : '#374151', fontWeight: '500' }}>
                                            🛣️ {r.name}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>
                            {activeRoutes.length === 0 && (
                                <Text style={{ color: '#9ca3af', fontStyle: 'italic' }}>Nenhuma rota disponível</Text>
                            )}
                        </View>

                        {/* Valor Diário */}
                        <View style={{ marginBottom: 24 }}>
                            <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Valor Diário (MZN) *</Text>
                            <TextInput
                                style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                                placeholder="2700"
                                value={dailyValue}
                                onChangeText={setDailyValue}
                                keyboardType="numeric"
                            />
                        </View>
                    </ScrollView>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading || !selectedVehicle || !selectedDriver || !dailyValue}
                        style={({ pressed }) => ({
                            backgroundColor: (pressed || loading || !selectedVehicle || !selectedDriver || !dailyValue) ? '#9ca3af' : '#22c55e',
                            borderRadius: 12,
                            padding: 16,
                            alignItems: 'center',
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{isEditing ? 'Actualizar' : 'Criar Acordo'}</Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

// Modal para adicionar/editar rota
function RouteModal({
    visible,
    onClose,
    onSave,
    initialData,
}: {
    visible: boolean;
    onClose: () => void;
    onSave: (route: { id?: string; name: string; origin: string; destination: string; distance_km?: number; notes?: string }) => Promise<void>;
    initialData?: Route;
}) {
    const [name, setName] = useState('');
    const [origin, setOrigin] = useState('');
    const [destination, setDestination] = useState('');
    const [distance, setDistance] = useState('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const isEditing = !!initialData;

    // Populate fields when editing
    useEffect(() => {
        if (initialData) {
            setName(initialData.name || '');
            setOrigin(initialData.origin || '');
            setDestination(initialData.destination || '');
            setDistance(initialData.distance_km?.toString() || '');
            setNotes(initialData.notes || '');
        } else {
            setName('');
            setOrigin('');
            setDestination('');
            setDistance('');
            setNotes('');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!name.trim() || !origin.trim() || !destination.trim()) {
            Alert.alert('Erro', 'Nome, origem e destino são obrigatórios');
            return;
        }
        setLoading(true);
        await onSave({
            id: initialData?.id,
            name: name.trim(),
            origin: origin.trim(),
            destination: destination.trim(),
            distance_km: distance ? parseFloat(distance) : undefined,
            notes: notes.trim() || undefined,
        });
        setLoading(false);
        if (!isEditing) {
            setName('');
            setOrigin('');
            setDestination('');
            setDistance('');
            setNotes('');
        }
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{isEditing ? 'Editar Rota' : 'Nova Rota'}</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Nome da Rota *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="Matola - Maputo Centro"
                            value={name}
                            onChangeText={setName}
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Origem *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="Matola"
                            value={origin}
                            onChangeText={setOrigin}
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Destino *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="Maputo Centro"
                            value={destination}
                            onChangeText={setDestination}
                        />
                    </View>

                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Distância (km)</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="15"
                            value={distance}
                            onChangeText={setDistance}
                            keyboardType="numeric"
                        />
                    </View>

                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Notas</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16, minHeight: 60 }}
                            placeholder="Observações adicionais..."
                            value={notes}
                            onChangeText={setNotes}
                            multiline
                        />
                    </View>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: (pressed || loading) ? '#9ca3af' : '#3b82f6',
                            borderRadius: 12,
                            padding: 16,
                            alignItems: 'center',
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600' }}>{isEditing ? 'Actualizar' : 'Guardar'}</Text>
                        )}
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

function ViaturaCard({ viatura, onPress, onDelete }: { viatura: Vehicle; onPress?: () => void; onDelete?: () => void }) {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => ({
                backgroundColor: pressed ? '#f9fafb' : '#ffffff',
                borderRadius: 12,
                padding: 16,
                marginBottom: 12,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.05,
                shadowRadius: 8,
                elevation: 2,
            })}
        >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: '#f3f4f6',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                    }}>
                        <FontAwesome name="car" size={20} color="#6b7280" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>
                            {viatura.plate}
                        </Text>
                        <Text style={{ fontSize: 14, color: '#6b7280' }}>
                            {viatura.model || 'Modelo N/A'}
                        </Text>
                    </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <StatusBadge status={viatura.status} />
                    {onPress && (
                        <Pressable onPress={onPress} style={{ padding: 4 }}>
                            <FontAwesome name="pencil" size={16} color="#3b82f6" />
                        </Pressable>
                    )}
                    {onDelete && (
                        <Pressable onPress={onDelete} style={{ padding: 4 }}>
                            <FontAwesome name="trash" size={16} color="#ef4444" />
                        </Pressable>
                    )}
                </View>
            </View>
        </Pressable>
    );
}

function MotoristaCard({ motorista, onEdit, onDelete }: { motorista: Driver; onEdit?: () => void; onDelete?: () => void }) {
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: '#f3f4f6',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                    }}>
                        <FontAwesome name="user" size={20} color="#6b7280" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                            {motorista.name}
                        </Text>
                        <Text style={{ fontSize: 14, color: '#6b7280' }}>
                            {motorista.phone || 'Sem telefone'}
                        </Text>
                        {motorista.license_number && (
                            <Text style={{ fontSize: 12, color: '#6b7280' }}>
                                Carta: {motorista.license_number}
                            </Text>
                        )}
                    </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <StatusBadge status={motorista.status} />
                    {onEdit && (
                        <Pressable onPress={onEdit} style={{ padding: 4 }}>
                            <FontAwesome name="pencil" size={16} color="#3b82f6" />
                        </Pressable>
                    )}
                    {onDelete && (
                        <Pressable onPress={onDelete} style={{ padding: 4 }}>
                            <FontAwesome name="trash" size={16} color="#ef4444" />
                        </Pressable>
                    )}
                </View>
            </View>
        </View>
    );
}

function RouteCard({ route, onEdit, onDelete }: { route: Route; onEdit?: () => void; onDelete?: () => void }) {
    return (
        <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            borderLeftWidth: 4,
            borderLeftColor: route.active ? '#3b82f6' : '#9ca3af',
        }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 8 }}>
                        {route.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                        <FontAwesome name="map-marker" size={14} color="#6b7280" />
                        <Text style={{ marginLeft: 6, fontSize: 14, color: '#6b7280' }}>
                            {route.origin} → {route.destination}
                        </Text>
                    </View>
                    {route.distance_km && (
                        <Text style={{ fontSize: 12, color: '#6b7280' }}>
                            📏 {route.distance_km} km
                        </Text>
                    )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <StatusBadge status={route.active ? 'active' : 'inactive'} />
                    {onEdit && (
                        <Pressable onPress={onEdit} style={{ padding: 4 }}>
                            <FontAwesome name="pencil" size={14} color="#3b82f6" />
                        </Pressable>
                    )}
                    {onDelete && (
                        <Pressable onPress={onDelete} style={{ padding: 4 }}>
                            <FontAwesome name="trash" size={14} color="#ef4444" />
                        </Pressable>
                    )}
                </View>
            </View>
        </View>
    );
}

function EmptyState({ icon, message }: { icon: string; message: string }) {
    return (
        <View style={{ padding: 40, alignItems: 'center' }}>
            <FontAwesome name={icon as any} size={48} color="#d1d5db" />
            <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                {message}
            </Text>
        </View>
    );
}

export default function ViaturasScreen() {
    const [activeTab, setActiveTab] = useState<TabType>('viaturas');
    const [showAddVehicle, setShowAddVehicle] = useState(false);
    const [showAddDriver, setShowAddDriver] = useState(false);
    const [showAddContract, setShowAddContract] = useState(false);
    const [showAddRoute, setShowAddRoute] = useState(false);

    // Edit states
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | undefined>();
    const [editingDriver, setEditingDriver] = useState<Driver | undefined>();
    const [editingContract, setEditingContract] = useState<any>();
    const [editingRoute, setEditingRoute] = useState<Route | undefined>();

    // Search and filters
    const [searchVehicles, setSearchVehicles] = useState('');
    const [searchDrivers, setSearchDrivers] = useState('');
    const [searchContracts, setSearchContracts] = useState('');
    const [searchRoutes, setSearchRoutes] = useState('');
    const [statusFilterVehicles, setStatusFilterVehicles] = useState<'all' | 'active' | 'maintenance' | 'inactive'>('all');
    const [statusFilterDrivers, setStatusFilterDrivers] = useState<'all' | 'active' | 'inactive'>('all');

    const { vehicles, loading: loadingVehicles, addVehicle, updateVehicle, deleteVehicle } = useVehicles();
    const { drivers, loading: loadingDrivers, addDriver, updateDriver, deleteDriver } = useDrivers();
    const { contracts, loading: loadingContracts, addContract, updateContract, deleteContract } = useContracts();
    const { routes, loading: loadingRoutes, addRoute, updateRoute, deleteRoute } = useRoutes();

    const tabs: { key: TabType; label: string; icon: string }[] = [
        { key: 'viaturas', label: 'Viaturas', icon: 'car' },
        { key: 'motoristas', label: 'Motoristas', icon: 'user' },
        { key: 'rotas', label: 'Rotas', icon: 'road' },
        { key: 'acordos', label: 'Acordos', icon: 'handshake-o' },
    ];

    // Filtered lists with useMemo
    const filteredVehicles = useMemo(() => {
        let filtered = [...vehicles];
        if (searchVehicles) {
            const search = searchVehicles.toLowerCase();
            filtered = filtered.filter(v => v.plate.toLowerCase().includes(search) || v.model?.toLowerCase().includes(search));
        }
        if (statusFilterVehicles !== 'all') {
            filtered = filtered.filter(v => v.status === statusFilterVehicles);
        }
        return filtered;
    }, [vehicles, searchVehicles, statusFilterVehicles]);

    const filteredDrivers = useMemo(() => {
        let filtered = [...drivers];
        if (searchDrivers) {
            const search = searchDrivers.toLowerCase();
            filtered = filtered.filter(d => d.name.toLowerCase().includes(search) || d.phone?.toLowerCase().includes(search));
        }
        if (statusFilterDrivers !== 'all') {
            filtered = filtered.filter(d => d.status === statusFilterDrivers);
        }
        return filtered;
    }, [drivers, searchDrivers, statusFilterDrivers]);

    const filteredContracts = useMemo(() => {
        let filtered = [...contracts];
        if (searchContracts) {
            const search = searchContracts.toLowerCase();
            filtered = filtered.filter(c =>
                c.vehicle?.plate?.toLowerCase().includes(search) ||
                c.driver?.name?.toLowerCase().includes(search)
            );
        }
        return filtered;
    }, [contracts, searchContracts]);

    const filteredRoutes = useMemo(() => {
        let filtered = [...routes];
        if (searchRoutes) {
            const search = searchRoutes.toLowerCase();
            filtered = filtered.filter(r =>
                r.name.toLowerCase().includes(search) ||
                r.origin.toLowerCase().includes(search) ||
                r.destination.toLowerCase().includes(search)
            );
        }
        return filtered.filter(r => r.active); // Only show active routes
    }, [routes, searchRoutes]);

    const handleAddVehicle = async (vehicle: { plate: string; model: string; notes?: string }) => {
        console.log('[ViaturasScreen] handleAddVehicle called with:', vehicle);
        const { data, error } = await addVehicle({ ...vehicle, status: 'active' });
        console.log('[ViaturasScreen] addVehicle result:', { data, error });
        if (error) {
            const errMsg = typeof error === 'string' ? error : (error as any).message || 'Erro desconhecido';
            Alert.alert('Erro', `Não foi possível adicionar a viatura: ${errMsg}`);
        } else {
            Alert.alert('Sucesso', `Viatura ${vehicle.plate} adicionada!`);
        }
    };

    const handleAddDriver = async (driver: { name: string; phone?: string; license_number?: string }) => {
        console.log('[ViaturasScreen] handleAddDriver called with:', driver);
        const { data, error } = await addDriver({ ...driver, status: 'active' });
        console.log('[ViaturasScreen] addDriver result:', { data, error });
        if (error) {
            const errMsg = typeof error === 'string' ? error : (error as any).message || 'Erro desconhecido';
            Alert.alert('Erro', `Não foi possível adicionar o motorista: ${errMsg}`);
        } else {
            Alert.alert('Sucesso', `Motorista ${driver.name} adicionado!`);
        }
    };

    const handleAddContract = async (contract: { vehicle_id: string; driver_id: string; daily_value: number; route_id?: string }) => {
        console.log('[ViaturasScreen] handleAddContract called with:', contract);
        const { data, error } = await addContract({
            ...contract,
            active: true,
            start_date: new Date().toISOString().split('T')[0]
        });
        console.log('[ViaturasScreen] addContract result:', { data, error });
        if (error) {
            const errMsg = typeof error === 'string' ? error : (error as any).message || 'Erro desconhecido';
            Alert.alert('Erro', `Não foi possível criar o acordo: ${errMsg}`);
        } else {
            Alert.alert('Sucesso', `Acordo criado com sucesso!`);
        }
    };

    const handleAddRoute = async (route: { name: string; origin: string; destination: string; distance_km?: number; notes?: string }) => {
        console.log('[ViaturasScreen] handleAddRoute called with:', route);
        const { data, error } = await addRoute({ ...route, active: true });
        console.log('[ViaturasScreen] addRoute result:', { data, error });
        if (error) {
            const errMsg = typeof error === 'string' ? error : (error as any).message || 'Erro desconhecido';
            Alert.alert('Erro', `Não foi possível criar a rota: ${errMsg}`);
        } else {
            Alert.alert('Sucesso', `Rota ${route.name} criada!`);
        }
    };

    const handleDeleteVehicle = (id: string, plate: string) => {
        Alert.alert(
            'Eliminar Viatura',
            `Tens a certeza que queres eliminar a viatura ${plate}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteVehicle(id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar a viatura');
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteDriver = (id: string, name: string) => {
        Alert.alert(
            'Eliminar Motorista',
            `Tens a certeza que queres eliminar o motorista ${name}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteDriver(id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar o motorista');
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteContract = (id: string) => {
        Alert.alert(
            'Eliminar Acordo',
            'Tens a certeza que queres eliminar este acordo?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteContract(id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar o acordo');
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteRoute = (id: string, name: string) => {
        Alert.alert(
            'Eliminar Rota',
            `Tens a certeza que queres eliminar a rota ${name}?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteRoute(id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar a rota');
                        }
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
            {/* Sub-tabs */}
            <View style={{
                flexDirection: 'row',
                backgroundColor: '#ffffff',
                paddingHorizontal: 16,
                borderBottomWidth: 1,
                borderBottomColor: '#e5e7eb',
            }}>
                {tabs.map(tab => (
                    <Pressable
                        key={tab.key}
                        onPress={() => setActiveTab(tab.key)}
                        style={{
                            flex: 1,
                            paddingVertical: 12,
                            alignItems: 'center',
                            borderBottomWidth: 2,
                            borderBottomColor: activeTab === tab.key ? '#22c55e' : 'transparent',
                        }}
                    >
                        <FontAwesome
                            name={tab.icon as any}
                            size={16}
                            color={activeTab === tab.key ? '#22c55e' : '#6b7280'}
                        />
                        <Text style={{
                            marginTop: 4,
                            fontSize: 12,
                            fontWeight: activeTab === tab.key ? '600' : '400',
                            color: activeTab === tab.key ? '#22c55e' : '#6b7280',
                        }}>
                            {tab.label}
                        </Text>
                    </Pressable>
                ))}
            </View>

            {/* Conteúdo */}
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {activeTab === 'viaturas' && (
                    <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {vehicles.length} viatura{vehicles.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable
                                onPress={() => setShowAddVehicle(true)}
                                style={{
                                    backgroundColor: '#22c55e',
                                    paddingHorizontal: 16,
                                    paddingVertical: 8,
                                    borderRadius: 8,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                }}
                            >
                                <FontAwesome name="plus" size={14} color="#ffffff" />
                                <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Adicionar</Text>
                            </Pressable>
                        </View>

                        {loadingVehicles ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#22c55e" />
                            </View>
                        ) : vehicles.length === 0 ? (
                            <EmptyState icon="car" message="Nenhuma viatura registada.{'\n'}Adiciona a tua primeira viatura!" />
                        ) : (
                            vehicles.map(viatura => (
                                <ViaturaCard
                                    key={viatura.id}
                                    viatura={viatura}
                                    onPress={() => setEditingVehicle(viatura)}
                                    onDelete={() => handleDeleteVehicle(viatura.id, viatura.plate)}
                                />
                            ))
                        )}
                    </>
                )}

                {activeTab === 'motoristas' && (
                    <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {drivers.length} motorista{drivers.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable
                                onPress={() => setShowAddDriver(true)}
                                style={{
                                    backgroundColor: '#22c55e',
                                    paddingHorizontal: 16,
                                    paddingVertical: 8,
                                    borderRadius: 8,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                }}
                            >
                                <FontAwesome name="plus" size={14} color="#ffffff" />
                                <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Adicionar</Text>
                            </Pressable>
                        </View>

                        {loadingDrivers ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#22c55e" />
                            </View>
                        ) : drivers.length === 0 ? (
                            <EmptyState icon="user" message="Nenhum motorista registado.{'\n'}Adiciona o teu primeiro motorista!" />
                        ) : (
                            drivers.map(motorista => (
                                <MotoristaCard
                                    key={motorista.id}
                                    motorista={motorista}
                                    onEdit={() => setEditingDriver(motorista)}
                                    onDelete={() => handleDeleteDriver(motorista.id, motorista.name)}
                                />
                            ))
                        )}
                    </>
                )}

                {activeTab === 'acordos' && (
                    <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {contracts.length} acordo{contracts.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable
                                onPress={() => setShowAddContract(true)}
                                style={{
                                    backgroundColor: '#22c55e',
                                    paddingHorizontal: 16,
                                    paddingVertical: 8,
                                    borderRadius: 8,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                }}>
                                <FontAwesome name="plus" size={14} color="#ffffff" />
                                <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Novo Acordo</Text>
                            </Pressable>
                        </View>

                        {loadingContracts ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#22c55e" />
                            </View>
                        ) : contracts.length === 0 ? (
                            <EmptyState icon="handshake-o" message="Nenhum acordo registado.{'\n'}Cria o primeiro acordo entre viatura e motorista!" />
                        ) : (
                            contracts.map(contract => (
                                <View key={contract.id} style={{
                                    backgroundColor: '#ffffff',
                                    borderRadius: 12,
                                    padding: 16,
                                    marginBottom: 12,
                                    borderLeftWidth: contract.route ? 4 : 0,
                                    borderLeftColor: '#3b82f6',
                                }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                                                🚗 {contract.vehicle?.plate || 'N/A'}
                                            </Text>
                                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                                👤 {contract.driver?.name || 'N/A'}
                                            </Text>
                                            {contract.route && (
                                                <View style={{ marginTop: 6, backgroundColor: '#eff6ff', padding: 6, borderRadius: 6 }}>
                                                    <Text style={{ fontSize: 13, fontWeight: '500', color: '#3b82f6' }}>
                                                        🛣️ {contract.route.name}
                                                    </Text>
                                                    <Text style={{ fontSize: 11, color: '#6b7280' }}>
                                                        {contract.route.origin} → {contract.route.destination}
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <Text style={{ fontSize: 16, fontWeight: '700', color: '#22c55e' }}>
                                                {contract.daily_value?.toLocaleString()} MZN
                                            </Text>
                                            <Text style={{ fontSize: 12, color: '#6b7280' }}>por dia</Text>
                                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                                                <Pressable
                                                    onPress={() => setEditingContract(contract)}
                                                    style={{ padding: 4 }}
                                                >
                                                    <FontAwesome name="pencil" size={14} color="#3b82f6" />
                                                </Pressable>
                                                <Pressable
                                                    onPress={() => handleDeleteContract(contract.id)}
                                                    style={{ padding: 4 }}
                                                >
                                                    <FontAwesome name="trash" size={14} color="#ef4444" />
                                                </Pressable>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            ))
                        )}
                    </>
                )}

                {activeTab === 'rotas' && (
                    <>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {routes.length} rota{routes.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable
                                onPress={() => setShowAddRoute(true)}
                                style={{
                                    backgroundColor: '#3b82f6',
                                    paddingHorizontal: 16,
                                    paddingVertical: 8,
                                    borderRadius: 8,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                }}>
                                <FontAwesome name="plus" size={14} color="#ffffff" />
                                <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Nova Rota</Text>
                            </Pressable>
                        </View>

                        {loadingRoutes ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#3b82f6" />
                            </View>
                        ) : routes.length === 0 ? (
                            <EmptyState icon="road" message="Nenhuma rota registada.\nCria a primeira rota para o teu negócio!" />
                        ) : (
                            routes.map(route => (
                                <RouteCard
                                    key={route.id}
                                    route={route}
                                    onEdit={() => setEditingRoute(route)}
                                    onDelete={() => handleDeleteRoute(route.id, route.name)}
                                />
                            ))
                        )}
                    </>
                )}
            </ScrollView>

            {/* Modals */}
            <VehicleModal
                visible={showAddVehicle || !!editingVehicle}
                onClose={() => { setShowAddVehicle(false); setEditingVehicle(undefined); }}
                onSave={async (data) => {
                    if (data.id) {
                        await updateVehicle(data.id, { plate: data.plate, model: data.model, notes: data.notes });
                    } else {
                        await addVehicle({ plate: data.plate, model: data.model, notes: data.notes, status: 'active' });
                    }
                }}
                initialData={editingVehicle}
            />
            <DriverModal
                visible={showAddDriver || !!editingDriver}
                onClose={() => { setShowAddDriver(false); setEditingDriver(undefined); }}
                onSave={async (data) => {
                    if (data.id) {
                        await updateDriver(data.id, { name: data.name, phone: data.phone, license_number: data.license_number });
                    } else {
                        await addDriver({ name: data.name, phone: data.phone, license_number: data.license_number, status: 'active' });
                    }
                }}
                initialData={editingDriver}
            />
            <ContractModal
                visible={showAddContract || !!editingContract}
                onClose={() => { setShowAddContract(false); setEditingContract(undefined); }}
                onSave={async (data) => {
                    if (data.id) {
                        await updateContract(data.id, { vehicle_id: data.vehicle_id, driver_id: data.driver_id, daily_value: data.daily_value, route_id: data.route_id });
                    } else {
                        await addContract({ vehicle_id: data.vehicle_id, driver_id: data.driver_id, daily_value: data.daily_value, route_id: data.route_id, active: true, start_date: new Date().toISOString().split('T')[0] });
                    }
                }}
                vehicles={vehicles}
                drivers={drivers}
                routes={routes}
                initialData={editingContract}
            />
            <RouteModal
                visible={showAddRoute || !!editingRoute}
                onClose={() => { setShowAddRoute(false); setEditingRoute(undefined); }}
                onSave={async (data) => {
                    if (data.id) {
                        await updateRoute(data.id, { name: data.name, origin: data.origin, destination: data.destination, distance_km: data.distance_km, notes: data.notes });
                    } else {
                        await addRoute({ name: data.name, origin: data.origin, destination: data.destination, distance_km: data.distance_km, notes: data.notes, active: true });
                    }
                }}
                initialData={editingRoute}
            />
        </SafeAreaView>
    );
}
