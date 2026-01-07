import { View, Text, ScrollView, Pressable, Modal, TextInput, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState, useMemo, useEffect } from 'react';
import { useMaintenance, useDocuments } from '@/lib/maintenance';
import { useVehicles } from '@/lib/hooks';

type TabType = 'manutencao' | 'documentos';

function formatMZN(valor: number): string {
    return valor.toLocaleString('pt-MZ') + ' MZN';
}

function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('pt-MZ');
}

// Modal para adicionar/editar manutenção
function MaintenanceModal({
    visible,
    onClose,
    vehicles,
    onSave,
    initialData,
}: {
    visible: boolean;
    onClose: () => void;
    vehicles: { id: string; plate: string }[];
    onSave: (data: any) => Promise<void>;
    initialData?: any;
}) {
    const [vehicleId, setVehicleId] = useState('');
    const [type, setType] = useState<'preventive' | 'corrective'>('preventive');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [cost, setCost] = useState('');
    const [loading, setLoading] = useState(false);
    const isEditing = !!initialData;

    // Populate fields when editing
    useEffect(() => {
        if (initialData) {
            setVehicleId(initialData.vehicle_id || '');
            setType(initialData.maintenance_type || 'preventive');
            setDescription(initialData.description || '');
            setDate(initialData.date || new Date().toISOString().split('T')[0]);
            setCost(initialData.cost_total?.toString() || '');
        } else {
            setVehicleId('');
            setType('preventive');
            setDescription('');
            setDate(new Date().toISOString().split('T')[0]);
            setCost('');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!vehicleId) {
            Alert.alert('Erro', 'Selecciona uma viatura');
            return;
        }
        if (!cost) {
            Alert.alert('Erro', 'Insere o custo');
            return;
        }

        setLoading(true);
        await onSave({
            id: initialData?.id,
            vehicle_id: vehicleId,
            maintenance_type: type,
            date: date,
            description,
            cost_total: parseFloat(cost),
        });
        setLoading(false);
        if (!isEditing) {
            setVehicleId('');
            setDescription('');
            setDate(new Date().toISOString().split('T')[0]);
            setCost('');
        }
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{isEditing ? 'Editar Manutenção' : 'Nova Manutenção'}</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    {/* Viatura selector */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Viatura *</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {vehicles.map(v => (
                                    <Pressable
                                        key={v.id}
                                        onPress={() => setVehicleId(v.id)}
                                        style={{
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            backgroundColor: vehicleId === v.id ? '#22c55e' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ color: vehicleId === v.id ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                            {v.plate}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>
                    </View>

                    {/* Tipo */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Tipo *</Text>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Pressable
                                onPress={() => setType('preventive')}
                                style={{
                                    flex: 1,
                                    padding: 12,
                                    borderRadius: 8,
                                    backgroundColor: type === 'preventive' ? '#22c55e' : '#f3f4f6',
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: type === 'preventive' ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                    🔧 Revisão
                                </Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setType('corrective')}
                                style={{
                                    flex: 1,
                                    padding: 12,
                                    borderRadius: 8,
                                    backgroundColor: type === 'corrective' ? '#ef4444' : '#f3f4f6',
                                    alignItems: 'center',
                                }}
                            >
                                <Text style={{ color: type === 'corrective' ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                    🚨 Avaria
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* Data */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Data *</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="AAAA-MM-DD"
                            value={date}
                            onChangeText={setDate}
                        />
                    </View>

                    {/* Descrição */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Descrição</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="Ex: Troca de óleo"
                            value={description}
                            onChangeText={setDescription}
                        />
                    </View>

                    {/* Custo */}
                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Custo total *</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8 }}>
                            <TextInput
                                style={{ flex: 1, padding: 12, fontSize: 16 }}
                                placeholder="0"
                                value={cost}
                                onChangeText={setCost}
                                keyboardType="numeric"
                            />
                            <Text style={{ paddingRight: 12, color: '#6b7280' }}>MZN</Text>
                        </View>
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

// Modal para adicionar/editar documento
function DocumentModal({
    visible,
    onClose,
    vehicles,
    onSave,
    initialData,
}: {
    visible: boolean;
    onClose: () => void;
    vehicles: { id: string; plate: string }[];
    onSave: (data: any) => Promise<void>;
    initialData?: any;
}) {
    const [vehicleId, setVehicleId] = useState('');
    const [docType, setDocType] = useState('');
    const [expiryDate, setExpiryDate] = useState('');
    const [cost, setCost] = useState('');
    const [loading, setLoading] = useState(false);
    const isEditing = !!initialData;

    const docTypes = ['Seguro', 'Inspeção', 'Licença', 'TIP', 'Outro'];

    // Populate fields when editing
    useEffect(() => {
        if (initialData) {
            setVehicleId(initialData.vehicle_id || '');
            setDocType(initialData.document_type || '');
            setExpiryDate(initialData.expiry_date || '');
            setCost(initialData.cost?.toString() || '');
        } else {
            setVehicleId('');
            setDocType('');
            setExpiryDate('');
            setCost('');
        }
    }, [initialData]);

    const handleSave = async () => {
        if (!vehicleId || !docType || !expiryDate) {
            Alert.alert('Erro', 'Preenche todos os campos obrigatórios');
            return;
        }

        setLoading(true);
        await onSave({
            id: initialData?.id,
            vehicle_id: vehicleId,
            document_type: docType,
            document_name: docType,
            expiry_date: expiryDate,
            cost: cost ? parseFloat(cost) : undefined,
        });
        setLoading(false);
        if (!isEditing) {
            setVehicleId('');
            setDocType('');
            setExpiryDate('');
            setCost('');
        }
        onClose();
    };

    return (
        <Modal visible={visible} animationType="slide" transparent>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
                <View style={{ backgroundColor: '#ffffff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>{isEditing ? 'Editar Documento' : 'Novo Documento'}</Text>
                        <Pressable onPress={onClose}>
                            <FontAwesome name="times" size={24} color="#6b7280" />
                        </Pressable>
                    </View>

                    {/* Viatura selector */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Viatura *</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {vehicles.map(v => (
                                    <Pressable
                                        key={v.id}
                                        onPress={() => setVehicleId(v.id)}
                                        style={{
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            backgroundColor: vehicleId === v.id ? '#22c55e' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ color: vehicleId === v.id ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                            {v.plate}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>
                    </View>

                    {/* Tipo documento */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Tipo *</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                {docTypes.map(t => (
                                    <Pressable
                                        key={t}
                                        onPress={() => setDocType(t)}
                                        style={{
                                            paddingHorizontal: 16,
                                            paddingVertical: 10,
                                            borderRadius: 8,
                                            backgroundColor: docType === t ? '#3b82f6' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ color: docType === t ? '#ffffff' : '#374151', fontWeight: '500' }}>
                                            {t}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>
                    </View>

                    {/* Data validade */}
                    <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Data de validade * (AAAA-MM-DD)</Text>
                        <TextInput
                            style={{ borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, padding: 12, fontSize: 16 }}
                            placeholder="2024-12-31"
                            value={expiryDate}
                            onChangeText={setExpiryDate}
                        />
                    </View>

                    {/* Custo */}
                    <View style={{ marginBottom: 24 }}>
                        <Text style={{ fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 }}>Custo (opcional)</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8 }}>
                            <TextInput
                                style={{ flex: 1, padding: 12, fontSize: 16 }}
                                placeholder="0"
                                value={cost}
                                onChangeText={setCost}
                                keyboardType="numeric"
                            />
                            <Text style={{ paddingRight: 12, color: '#6b7280' }}>MZN</Text>
                        </View>
                    </View>

                    <Pressable
                        onPress={handleSave}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: pressed || loading ? '#1d4ed8' : '#3b82f6',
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

function StatusBadge({ status }: { status: string }) {
    const config = {
        ok: { bg: '#dcfce7', text: '#166534', label: 'Válido', icon: 'check-circle' },
        warning: { bg: '#fef3c7', text: '#92400e', label: 'Atenção', icon: 'exclamation-circle' },
        danger: { bg: '#fee2e2', text: '#991b1b', label: 'Urgente', icon: 'exclamation-triangle' },
        expired: { bg: '#7f1d1d', text: '#ffffff', label: 'Expirado', icon: 'times-circle' },
        overdue: { bg: '#7f1d1d', text: '#ffffff', label: 'Atrasado', icon: 'times-circle' },
        urgent: { bg: '#fee2e2', text: '#991b1b', label: 'Urgente', icon: 'exclamation-triangle' },
        soon: { bg: '#fef3c7', text: '#92400e', label: 'Em breve', icon: 'clock-o' },
    }[status] || { bg: '#f3f4f6', text: '#6b7280', label: status, icon: 'circle' };

    return (
        <View style={{
            backgroundColor: config.bg,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 12,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
        }}>
            <FontAwesome name={config.icon as any} size={10} color={config.text} />
            <Text style={{ color: config.text, fontSize: 11, fontWeight: '700' }}>{config.label.toUpperCase()}</Text>
        </View>
    );
}

export default function RevisaoScreen() {
    const [activeTab, setActiveTab] = useState<TabType>('manutencao');
    const [showAddMaintenance, setShowAddMaintenance] = useState(false);
    const [showAddDocument, setShowAddDocument] = useState(false);

    // Edit states
    const [editingMaintenance, setEditingMaintenance] = useState<any>();
    const [editingDocument, setEditingDocument] = useState<any>();

    // Search and filters
    const [searchMaint, setSearchMaint] = useState('');
    const [searchDocs, setSearchDocs] = useState('');
    const [vehicleFilterMaint, setVehicleFilterMaint] = useState<string>('all');
    const [vehicleFilterDocs, setVehicleFilterDocs] = useState<string>('all');
    const [typeFilter, setTypeFilter] = useState<'all' | 'preventive' | 'corrective'>('all');
    const [statusFilter, setStatusFilter] = useState<'all' | 'expired' | 'danger' | 'warning' | 'ok'>('all');
    const [sortMaint, setSortMaint] = useState<'date' | 'cost'>('date');
    const [sortDocs, setSortDocs] = useState<'expiry' | 'status'>('expiry');

    const { vehicles } = useVehicles();
    const { records, loading: loadingMaint, addRecord, updateRecord, deleteRecord, fetchRecords } = useMaintenance();
    const { getDocumentsWithStatus, loading: loadingDocs, addDocument, updateDocument, deleteDocument, fetchDocuments, getStats } = useDocuments();

    const documentsWithStatus = getDocumentsWithStatus();
    const stats = getStats();

    const tabs: { key: TabType; label: string; icon: string }[] = [
        { key: 'manutencao', label: 'Manutenção', icon: 'wrench' },
        { key: 'documentos', label: 'Documentos', icon: 'file-text' },
    ];

    // Filtered and sorted maintenance records
    const filteredRecords = useMemo(() => {
        let filtered = [...records];

        // Search
        if (searchMaint) {
            const search = searchMaint.toLowerCase();
            filtered = filtered.filter(r =>
                (r.description?.toLowerCase().includes(search)) ||
                (r.vehicle?.plate?.toLowerCase().includes(search))
            );
        }

        // Vehicle filter
        if (vehicleFilterMaint !== 'all') {
            filtered = filtered.filter(r => r.vehicle_id === vehicleFilterMaint);
        }

        // Type filter
        if (typeFilter !== 'all') {
            filtered = filtered.filter(r => r.maintenance_type === typeFilter);
        }

        // Sort
        filtered.sort((a, b) => {
            if (sortMaint === 'date') {
                return new Date(b.date).getTime() - new Date(a.date).getTime();
            } else {
                return b.cost_total - a.cost_total;
            }
        });

        return filtered;
    }, [records, searchMaint, vehicleFilterMaint, typeFilter, sortMaint]);

    // Filtered and sorted documents
    const filteredDocuments = useMemo(() => {
        let filtered = documentsWithStatus;

        // Search
        if (searchDocs) {
            const search = searchDocs.toLowerCase();
            filtered = filtered.filter(d =>
                (d.document_type?.toLowerCase().includes(search)) ||
                (d.vehicle?.plate?.toLowerCase().includes(search))
            );
        }

        // Vehicle filter
        if (vehicleFilterDocs !== 'all') {
            filtered = filtered.filter(d => d.vehicle_id === vehicleFilterDocs);
        }

        // Status filter
        if (statusFilter !== 'all') {
            filtered = filtered.filter(d => d.status === statusFilter);
        }

        // Sort
        filtered.sort((a, b) => {
            if (sortDocs === 'expiry') {
                return new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime();
            } else {
                const statusOrder = { 'expired': 0, 'danger': 1, 'warning': 2, 'ok': 3 };
                return statusOrder[a.status] - statusOrder[b.status];
            }
        });

        return filtered;
    }, [documentsWithStatus, searchDocs, vehicleFilterDocs, statusFilter, sortDocs]);

    const handleAddMaintenance = async (data: any) => {
        const { error } = await addRecord(data);
        if (error) {
            Alert.alert('Erro', 'Não foi possível guardar');
        }
    };

    const handleAddDocument = async (data: any) => {
        const { error } = await addDocument(data);
        if (error) {
            Alert.alert('Erro', 'Não foi possível guardar');
        }
    };

    const handleDeleteMaintenance = (id: string, description: string) => {
        Alert.alert(
            'Confirmar',
            `Eliminar "${description || 'esta manutenção'}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteRecord(id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar');
                        }
                    }
                }
            ]
        );
    };

    const handleDeleteDocument = (id: string, docType: string) => {
        Alert.alert(
            'Confirmar',
            `Eliminar documento "${docType}"?`,
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: async () => {
                        const { error } = await deleteDocument(id);
                        if (error) {
                            Alert.alert('Erro', 'Não foi possível eliminar');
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

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
                {activeTab === 'manutencao' && (
                    <>
                        {/* Search and filters */}
                        <View style={{ marginBottom: 16 }}>
                            {/* Search bar */}
                            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', paddingHorizontal: 12, marginBottom: 12 }}>
                                <FontAwesome name="search" size={16} color="#6b7280" />
                                <TextInput
                                    style={{ flex: 1, padding: 10, fontSize: 15 }}
                                    placeholder="Pesquisar..."
                                    value={searchMaint}
                                    onChangeText={setSearchMaint}
                                />
                                {searchMaint ? (
                                    <Pressable onPress={() => setSearchMaint('')}>
                                        <FontAwesome name="times-circle" size={16} color="#6b7280" />
                                    </Pressable>
                                ) : null}
                            </View>

                            {/* Filter chips */}
                            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    {/* Vehicle filter */}
                                    <Pressable
                                        onPress={() => setVehicleFilterMaint('all')}
                                        style={{
                                            paddingHorizontal: 12,
                                            paddingVertical: 6,
                                            borderRadius: 16,
                                            backgroundColor: vehicleFilterMaint === 'all' ? '#22c55e' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ fontSize: 13, color: vehicleFilterMaint === 'all' ? '#ffffff' : '#6b7280' }}>
                                            Todas
                                        </Text>
                                    </Pressable>
                                    {vehicles.map(v => (
                                        <Pressable
                                            key={v.id}
                                            onPress={() => setVehicleFilterMaint(v.id)}
                                            style={{
                                                paddingHorizontal: 12,
                                                paddingVertical: 6,
                                                borderRadius: 16,
                                                backgroundColor: vehicleFilterMaint === v.id ? '#22c55e' : '#f3f4f6',
                                            }}
                                        >
                                            <Text style={{ fontSize: 13, color: vehicleFilterMaint === v.id ? '#ffffff' : '#6b7280' }}>
                                                {v.plate}
                                            </Text>
                                        </Pressable>
                                    ))}

                                    {/* Type filter */}
                                    <View style={{ width: 1, backgroundColor: '#e5e7eb', marginHorizontal: 4 }} />
                                    <Pressable
                                        onPress={() => setTypeFilter('all')}
                                        style={{
                                            paddingHorizontal: 12,
                                            paddingVertical: 6,
                                            borderRadius: 16,
                                            backgroundColor: typeFilter === 'all' ? '#3b82f6' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ fontSize: 13, color: typeFilter === 'all' ? '#ffffff' : '#6b7280' }}>
                                            Tudo
                                        </Text>
                                    </Pressable>
                                    <Pressable
                                        onPress={() => setTypeFilter('preventive')}
                                        style={{
                                            paddingHorizontal: 12,
                                            paddingVertical: 6,
                                            borderRadius: 16,
                                            backgroundColor: typeFilter === 'preventive' ? '#22c55e' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ fontSize: 13, color: typeFilter === 'preventive' ? '#ffffff' : '#6b7280' }}>
                                            Revisão
                                        </Text>
                                    </Pressable>
                                    <Pressable
                                        onPress={() => setTypeFilter('corrective')}
                                        style={{
                                            paddingHorizontal: 12,
                                            paddingVertical: 6,
                                            borderRadius: 16,
                                            backgroundColor: typeFilter === 'corrective' ? '#ef4444' : '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ fontSize: 13, color: typeFilter === 'corrective' ? '#ffffff' : '#6b7280' }}>
                                            Avaria
                                        </Text>
                                    </Pressable>

                                    {/* Sort */}
                                    <View style={{ width: 1, backgroundColor: '#e5e7eb', marginHorizontal: 4 }} />
                                    <Pressable
                                        onPress={() => setSortMaint(sortMaint === 'date' ? 'cost' : 'date')}
                                        style={{
                                            paddingHorizontal: 12,
                                            paddingVertical: 6,
                                            borderRadius: 16,
                                            backgroundColor: '#f3f4f6',
                                        }}
                                    >
                                        <Text style={{ fontSize: 13, color: '#6b7280' }}>
                                            {sortMaint === 'date' ? '📅 Data' : '💰 Custo'}
                                        </Text>
                                    </Pressable>
                                </View>
                            </ScrollView>
                        </View>

                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {filteredRecords.length} de {records.length} registo{records.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable
                                onPress={() => setShowAddMaintenance(true)}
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
                                <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Nova</Text>
                            </Pressable>
                        </View>

                        {loadingMaint ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#22c55e" />
                            </View>
                        ) : filteredRecords.length === 0 ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <FontAwesome name="wrench" size={48} color="#d1d5db" />
                                <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                                    Nenhuma manutenção{(searchMaint || vehicleFilterMaint !== 'all' || typeFilter !== 'all') ? ' encontrada' : ' registada'}.
                                </Text>
                            </View>
                        ) : (
                            filteredRecords.map(item => (
                                <View key={item.id} style={{
                                    backgroundColor: '#ffffff',
                                    borderRadius: 12,
                                    padding: 16,
                                    marginBottom: 12,
                                    borderLeftWidth: 4,
                                    borderLeftColor: item.maintenance_type === 'preventive' ? '#22c55e' : '#ef4444',
                                    shadowColor: '#000',
                                    shadowOffset: { width: 0, height: 1 },
                                    shadowOpacity: 0.1,
                                    shadowRadius: 2,
                                    elevation: 2,
                                }}>
                                    {/* Header */}
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                                        <View style={{ flex: 1 }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                                <FontAwesome name="car" size={14} color="#6b7280" />
                                                <Text style={{ marginLeft: 6, fontSize: 13, fontWeight: '600', color: '#374151' }}>
                                                    {item.vehicle?.plate || 'N/A'}
                                                </Text>
                                                <View style={{
                                                    marginLeft: 8,
                                                    paddingHorizontal: 8,
                                                    paddingVertical: 2,
                                                    borderRadius: 4,
                                                    backgroundColor: item.maintenance_type === 'preventive' ? '#dcfce7' : '#fee2e2',
                                                }}>
                                                    <Text style={{
                                                        fontSize: 11,
                                                        fontWeight: '600',
                                                        color: item.maintenance_type === 'preventive' ? '#166534' : '#991b1b',
                                                    }}>
                                                        {item.maintenance_type === 'preventive' ? 'REVISÃO' : 'AVARIA'}
                                                    </Text>
                                                </View>
                                            </View>
                                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
                                                {item.description || (item.maintenance_type === 'preventive' ? 'Manutenção preventiva' : 'Manutenção corretiva')}
                                            </Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <Text style={{ fontSize: 18, fontWeight: '700', color: '#ef4444' }}>
                                                -{formatMZN(item.cost_total)}
                                            </Text>
                                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                                                <Pressable
                                                    onPress={() => setEditingMaintenance(item)}
                                                    style={{ padding: 4 }}
                                                >
                                                    <FontAwesome name="pencil" size={14} color="#3b82f6" />
                                                </Pressable>
                                                <Pressable
                                                    onPress={() => handleDeleteMaintenance(item.id, item.description || '')}
                                                    style={{ padding: 4 }}
                                                >
                                                    <FontAwesome name="trash" size={14} color="#ef4444" />
                                                </Pressable>
                                            </View>
                                        </View>
                                    </View>

                                    {/* Footer */}
                                    <View style={{ paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <FontAwesome name="calendar" size={12} color="#6b7280" />
                                            <Text style={{ marginLeft: 6, fontSize: 12, color: '#6b7280' }}>
                                                {formatDate(item.date)}
                                            </Text>
                                        </View>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <FontAwesome
                                                name={item.maintenance_type === 'preventive' ? 'wrench' : 'exclamation-triangle'}
                                                size={12}
                                                color={item.maintenance_type === 'preventive' ? '#22c55e' : '#ef4444'}
                                            />
                                        </View>
                                    </View>
                                </View>
                            ))
                        )}
                    </>
                )}

                {activeTab === 'documentos' && (
                    <>
                        {/* Stats */}
                        {stats.total > 0 && (
                            <View style={{ flexDirection: 'row', marginBottom: 16, gap: 8 }}>
                                {stats.expired > 0 && (
                                    <View style={{ flex: 1, backgroundColor: '#7f1d1d', borderRadius: 8, padding: 12, alignItems: 'center' }}>
                                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#ffffff' }}>{stats.expired}</Text>
                                        <Text style={{ fontSize: 11, color: '#fecaca' }}>Expirados</Text>
                                    </View>
                                )}
                                {stats.danger > 0 && (
                                    <View style={{ flex: 1, backgroundColor: '#fee2e2', borderRadius: 8, padding: 12, alignItems: 'center' }}>
                                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#991b1b' }}>{stats.danger}</Text>
                                        <Text style={{ fontSize: 11, color: '#991b1b' }}>Urgente</Text>
                                    </View>
                                )}
                                {stats.warning > 0 && (
                                    <View style={{ flex: 1, backgroundColor: '#fef3c7', borderRadius: 8, padding: 12, alignItems: 'center' }}>
                                        <Text style={{ fontSize: 20, fontWeight: '700', color: '#92400e' }}>{stats.warning}</Text>
                                        <Text style={{ fontSize: 11, color: '#92400e' }}>Atenção</Text>
                                    </View>
                                )}
                            </View>
                        )}

                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <Text style={{ fontSize: 14, color: '#6b7280' }}>
                                {documentsWithStatus.length} documento{documentsWithStatus.length !== 1 ? 's' : ''}
                            </Text>
                            <Pressable
                                onPress={() => setShowAddDocument(true)}
                                style={{
                                    backgroundColor: '#3b82f6',
                                    paddingHorizontal: 16,
                                    paddingVertical: 8,
                                    borderRadius: 8,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                }}
                            >
                                <FontAwesome name="plus" size={14} color="#ffffff" />
                                <Text style={{ color: '#ffffff', marginLeft: 8, fontWeight: '500' }}>Novo</Text>
                            </Pressable>
                        </View>

                        {loadingDocs ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <ActivityIndicator size="large" color="#3b82f6" />
                            </View>
                        ) : filteredDocuments.length === 0 ? (
                            <View style={{ padding: 40, alignItems: 'center' }}>
                                <FontAwesome name="file-text" size={48} color="#d1d5db" />
                                <Text style={{ marginTop: 16, fontSize: 16, color: '#6b7280', textAlign: 'center' }}>
                                    Nenhum documento{(searchDocs || vehicleFilterDocs !== 'all' || statusFilter !== 'all') ? ' encontrado' : ' registado'}.
                                </Text>
                            </View>
                        ) : (
                            filteredDocuments.map(doc => (
                                <View key={doc.id} style={{
                                    backgroundColor: '#ffffff',
                                    borderRadius: 12,
                                    padding: 16,
                                    marginBottom: 12,
                                    borderLeftWidth: 4,
                                    borderLeftColor:
                                        doc.status === 'expired' ? '#7f1d1d' :
                                            doc.status === 'danger' ? '#ef4444' :
                                                doc.status === 'warning' ? '#eab308' : '#22c55e',
                                }}>
                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 14, color: '#6b7280' }}>{doc.vehicle?.plate || 'N/A'}</Text>
                                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>{doc.document_type}</Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <StatusBadge status={doc.status} />
                                            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                                                <Pressable
                                                    onPress={() => setEditingDocument(doc)}
                                                    style={{ padding: 4 }}
                                                >
                                                    <FontAwesome name="pencil" size={16} color="#3b82f6" />
                                                </Pressable>
                                                <Pressable
                                                    onPress={() => handleDeleteDocument(doc.id, doc.document_type)}
                                                    style={{ padding: 4 }}
                                                >
                                                    <FontAwesome name="trash" size={16} color="#ef4444" />
                                                </Pressable>
                                            </View>
                                        </View>
                                    </View>
                                    <View style={{ marginTop: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <Text style={{ fontSize: 13, color: '#6b7280' }}>
                                            Expira: {formatDate(doc.expiry_date)}
                                        </Text>
                                        <Text style={{
                                            fontSize: 13,
                                            fontWeight: '600',
                                            color: doc.daysUntil < 0 ? '#991b1b' : doc.daysUntil <= 30 ? '#ea580c' : '#6b7280'
                                        }}>
                                            {doc.daysUntil < 0
                                                ? `Expirado há ${Math.abs(doc.daysUntil)} dias`
                                                : `${doc.daysUntil} dias`
                                            }
                                        </Text>
                                    </View>
                                </View>
                            ))
                        )}
                    </>
                )}
            </ScrollView>

            {/* Modals */}
            <MaintenanceModal
                visible={showAddMaintenance || !!editingMaintenance}
                onClose={() => { setShowAddMaintenance(false); setEditingMaintenance(undefined); }}
                vehicles={vehicles}
                onSave={async (data) => {
                    if (data.id) {
                        await updateRecord(data.id, { vehicle_id: data.vehicle_id, maintenance_type: data.maintenance_type, date: data.date, description: data.description, cost_total: data.cost_total });
                    } else {
                        await addRecord(data);
                    }
                }}
                initialData={editingMaintenance}
            />
            <DocumentModal
                visible={showAddDocument || !!editingDocument}
                onClose={() => { setShowAddDocument(false); setEditingDocument(undefined); }}
                vehicles={vehicles}
                onSave={async (data) => {
                    if (data.id) {
                        await updateDocument(data.id, { vehicle_id: data.vehicle_id, document_type: data.document_type, document_name: data.document_name, expiry_date: data.expiry_date, cost: data.cost });
                    } else {
                        await addDocument(data);
                    }
                }}
                initialData={editingDocument}
            />
        </SafeAreaView>
    );
}
