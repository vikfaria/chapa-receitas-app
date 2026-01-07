import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback, useState, useEffect } from 'react';
import { useTodayContracts } from '@/lib/deliveries';
import { useVehicles, useOrganization } from '@/lib/hooks';
import { useWallet } from '@/lib/wallet';
import { useDriverDebts } from '@/lib/debts';
import { useDocuments } from '@/lib/maintenance';
import { useAuth } from '@/lib/auth';
import { useScheduleEventsForDate } from '@/lib/calendar';
import { supabase } from '@/lib/supabase';

function formatMZN(valor: number): string {
  return valor.toLocaleString('pt-MZ') + ' MZN';
}

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'full':
      return <FontAwesome name="check-circle" size={16} color="#22c55e" />;
    case 'partial':
      return <FontAwesome name="exclamation-circle" size={16} color="#eab308" />;
    case 'missed':
      return <FontAwesome name="times-circle" size={16} color="#ef4444" />;
    default:
      return null;
  }
}

export default function DashboardScreen() {
  const router = useRouter();
  const { contracts, loading, totals, pendingCount, addDelivery, fetchDeliveries } = useTodayContracts();
  const { vehicles } = useVehicles();
  const { balance, fetchTransactions } = useWallet();
  const { debts, fetchDebts } = useDriverDebts();
  const { getDocumentsWithStatus, fetchDocuments } = useDocuments();

  // Calendar schedule for today
  const today = new Date().toISOString().split('T')[0];
  const { isOwnerWorkDay, isDriverDay, isRestDay, hasScheduleEvents, loading: loadingSchedule, fetchEvents } = useScheduleEventsForDate(today);

  // Check if ANY schedule exists (not just for today)
  const [hasAnySchedule, setHasAnySchedule] = useState<boolean | null>(null);
  const { organizationId } = useOrganization();

  // Function to check if any schedule exists
  const checkSchedule = useCallback(async () => {
    if (!organizationId) return;

    const { data, error } = await supabase
      .from('schedule_events')
      .select('id')
      .eq('organization_id', organizationId)
      .limit(1);

    if (!error) {
      setHasAnySchedule((data?.length ?? 0) > 0);
    } else if (__DEV__) {
      console.error('[Dashboard] Schedule check error:', error);
    }
  }, [organizationId]);

  // Refetch data quando o ecrã ganha foco (volta de outra página)
  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
      fetchDebts();
      fetchDocuments();
      fetchEvents();  // Refresh calendar schedule data
      fetchDeliveries();  // Refresh deliveries and pending count
      checkSchedule();  // Check if schedule exists
    }, [fetchTransactions, fetchDebts, fetchDocuments, fetchEvents, fetchDeliveries, checkSchedule])
  );

  const totalEsperado = contracts.reduce((acc, c) => acc + c.daily_value, 0);

  // Helper para obter saldo de um motorista
  const getDriverBalance = (driverId: string): number => {
    const driverDebt = debts.find(d => d.driver.id === driverId);
    return driverDebt?.balance || 0;
  };

  // Calcular valor efectivo por contrato:
  // - Se motorista NÃO tem dívida → valor esperado (já foi pago via acerto)
  // - Se motorista TEM dívida → valor entregue
  const calcularValorEfectivo = (contract: any): number => {
    if (!contract.hasDelivery) return 0;
    const driverBalance = getDriverBalance(contract.driver_id);
    const isSettled = driverBalance <= 0;
    return isSettled ? contract.daily_value : (contract.delivery?.delivered_value || 0);
  };

  // Total efectivo = soma dos valores efectivos de cada contrato
  const totalEfectivo = contracts.reduce((acc, c) => acc + calcularValorEfectivo(c), 0);

  // Progresso = total efectivo / total esperado
  const progresso = totalEsperado > 0
    ? Math.min(100, (totalEfectivo / totalEsperado) * 100)
    : 0;

  // Valor a mostrar: usar o total efectivo
  const valorMostrar = totalEfectivo;

  const completedDeliveries = contracts.filter(c => c.hasDelivery);
  const activeVehicles = vehicles.filter(v => v.status === 'active').length;

  // Calcular dividas totais (saldo positivo = deve dinheiro)
  const totalDebt = debts
    .filter(d => d.balance > 0)
    .reduce((acc, d) => acc + d.balance, 0);
  const driversWithDebt = debts.filter(d => d.balance > 0).length;

  // Documentos próximos de expirar
  const expiringDocs = getDocumentsWithStatus()
    .filter(d => d.status !== 'ok')
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 5); // Mostrar apenas os 5 mais urgentes



  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        {/* Carteira - Saldo */}
        <Pressable
          onPress={() => router.push('/(stack)/carteira')}
          style={{
            backgroundColor: '#1e3a5f',
            borderRadius: 16,
            padding: 20,
            marginBottom: 16,
          }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>Saldo da Carteira</Text>
              <Text style={{ fontSize: 28, fontWeight: '700', color: '#ffffff', marginTop: 4 }}>
                {formatMZN(balance)}
              </Text>
            </View>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: 'rgba(255,255,255,0.15)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <FontAwesome name="credit-card" size={20} color="#ffffff" />
            </View>
          </View>
          <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.5)', marginTop: 12 }}>
            Toca para ver transações →
          </Text>
        </Pressable>

        {/* Cartão de Dívidas (só aparece se houver dívidas) */}
        {totalDebt > 0 && (
          <Pressable
            onPress={() => router.push('/(stack)/dividas')}
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 16,
              padding: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#fecaca',
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: '#fee2e2',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}>
                  <FontAwesome name="exclamation-triangle" size={18} color="#dc2626" />
                </View>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#991b1b' }}>
                    Dívidas Pendentes
                  </Text>
                  <Text style={{ fontSize: 12, color: '#b91c1c' }}>
                    {driversWithDebt} motorista{driversWithDebt > 1 ? 's' : ''} deve{driversWithDebt > 1 ? 'm' : ''}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#dc2626' }}>
                {formatMZN(totalDebt)}
              </Text>
            </View>
          </Pressable>
        )}

        {/* Card de Documentos a Expirar */}
        {expiringDocs.length > 0 && (
          <Pressable
            onPress={() => router.push('/(tabs)/revisao')}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#e5e7eb',
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <FontAwesome name="file-text" size={18} color="#0ea5e9" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827', marginLeft: 8 }}>
                Documentos a Expirar
              </Text>
            </View>

            {expiringDocs.map(doc => {
              const bgColor = doc.status === 'expired' ? '#7f1d1d'
                : doc.status === 'danger' ? '#fef2f2'
                  : '#fefce8';
              const textColor = doc.status === 'expired' ? '#ffffff'
                : doc.status === 'danger' ? '#991b1b'
                  : '#854d0e';
              const borderColor = doc.status === 'expired' ? '#7f1d1d'
                : doc.status === 'danger' ? '#fecaca'
                  : '#fde68a';

              return (
                <View
                  key={doc.id}
                  style={{
                    backgroundColor: bgColor,
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 8,
                    borderWidth: 1,
                    borderColor: borderColor,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: textColor }}>
                      {doc.vehicle?.plate || 'N/A'} • {doc.document_type}
                    </Text>
                    <Text style={{ fontSize: 12, color: textColor, opacity: 0.8 }}>
                      {doc.daysUntil < 0
                        ? `Expirado há ${Math.abs(doc.daysUntil)} dias`
                        : `Expira em ${doc.daysUntil} dias`
                      }
                    </Text>
                  </View>
                  <FontAwesome
                    name={doc.status === 'expired' ? 'times-circle' : 'exclamation-triangle'}
                    size={20}
                    color={textColor}
                  />
                </View>
              );
            })}

            <Text style={{ fontSize: 12, color: '#6b7280', textAlign: 'center', marginTop: 4 }}>
              Toca para gerir documentos →
            </Text>
          </Pressable>
        )}

        {/* Bloco 1 - Hoje */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 20,
          marginBottom: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 2,
        }}>
          <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 4 }}>
            Receita de hoje
          </Text>

          {loading ? (
            <ActivityIndicator size="small" color="#22c55e" style={{ marginVertical: 20 }} />
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 }}>
                <Text style={{ fontSize: 32, fontWeight: '700', color: '#111827' }}>
                  {formatMZN(valorMostrar)}
                </Text>
                <Text style={{ fontSize: 14, color: '#6b7280', marginLeft: 8 }}>
                  / {formatMZN(totalEsperado)}
                </Text>
              </View>

              {/* Barra de progresso */}
              <View style={{
                height: 8,
                backgroundColor: '#e5e7eb',
                borderRadius: 4,
                marginBottom: 8,
              }}>
                <View style={{
                  height: 8,
                  width: `${Math.min(progresso, 100)}%`,
                  backgroundColor: '#22c55e',
                  borderRadius: 4,
                }} />
              </View>
              <Text style={{ fontSize: 12, color: '#6b7280', textAlign: 'center' }}>
                {progresso.toFixed(0)}% da meta diária
              </Text>
            </>
          )}

          {/* Botão principal */}
          <Pressable
            style={({ pressed }) => ({
              backgroundColor: pressed ? '#16a34a' : '#22c55e',
              borderRadius: 12,
              padding: 16,
              marginTop: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            })}
            onPress={() => router.push('/(tabs)/entregas')}
          >
            <FontAwesome name="plus" size={18} color="#ffffff" />
            <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: '600', marginLeft: 8 }}>
              Registar Entrega
            </Text>
          </Pressable>
        </View>

        {/* Schedule Context Card - Contextual based on calendar */}
        {loadingSchedule ? (
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
            alignItems: 'center',
          }}>
            <ActivityIndicator color="#22c55e" />
            <Text style={{ color: '#6b7280', fontSize: 12, marginTop: 8 }}>A carregar calendário...</Text>
          </View>
        ) : hasAnySchedule === false ? (
          <Pressable
            onPress={() => router.push('/(stack)/calendario')}
            style={{
              backgroundColor: '#dbeafe',
              borderRadius: 12,
              padding: 16,
              marginBottom: 16,
              borderLeftWidth: 4,
              borderLeftColor: '#3b82f6',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <FontAwesome name="calendar-times-o" size={20} color="#1e40af" />
              <Text style={{ fontSize: 16, fontWeight: '600', color: '#1e40af', marginLeft: 12 }}>
                Sem Escala Definida
              </Text>
            </View>
            <Text style={{ fontSize: 13, color: '#1e3a8a', marginBottom: 8 }}>
              Configure a escala de trabalho para ver informações contextuais aqui.
            </Text>
            <Text style={{ fontSize: 12, color: '#3b82f6', fontWeight: '600' }}>
              Toca para configurar →
            </Text>
          </Pressable>
        ) : !hasScheduleEvents ? (
          <View style={{
            backgroundColor: '#f3f4f6',
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
            borderLeftWidth: 4,
            borderLeftColor: '#6b7280',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome name="calendar-o" size={24} color="#6b7280" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#374151' }}>
                  Sem Entregas para Hoje
                </Text>
                <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
                  Nenhuma atividade programada
                </Text>
              </View>
            </View>
          </View>
        ) : isRestDay ? (
          <View style={{
            backgroundColor: '#f3f4f6',
            borderRadius: 12,
            padding: 16,
            marginBottom: 16,
            borderLeftWidth: 4,
            borderLeftColor: '#6b7280',
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome name="bed" size={24} color="#6b7280" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#374151' }}>
                  Dia de Folga 😴
                </Text>
                <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
                  Sem entregas esperadas hoje
                </Text>
              </View>
            </View>
          </View>
        ) : isDriverDay ? (
          <Pressable
            onPress={() => router.push('/(tabs)/entregas')}
            style={{
              backgroundColor: '#ede9fe',
              borderRadius: 12,
              padding: 16,
              marginBottom: 16,
              borderLeftWidth: 4,
              borderLeftColor: '#8b5cf6',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome name="user" size={24} color="#7c3aed" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#5b21b6' }}>
                  Dia do Motorista 👤
                </Text>
                <Text style={{ fontSize: 13, color: '#7c3aed', marginTop: 4 }}>
                  {pendingCount > 0
                    ? `${pendingCount} entrega${pendingCount > 1 ? 's' : ''} - Receita para motorista`
                    : 'Receita de hoje vai para o motorista'
                  }
                </Text>
              </View>
              {pendingCount > 0 && (
                <FontAwesome name="clock-o" size={20} color="#7c3aed" />
              )}
            </View>
          </Pressable>
        ) : isOwnerWorkDay ? (
          <Pressable
            onPress={() => router.push('/(tabs)/entregas')}
            style={{
              backgroundColor: '#dcfce7',
              borderRadius: 12,
              padding: 16,
              marginBottom: 16,
              borderLeftWidth: 4,
              borderLeftColor: '#22c55e',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome name="briefcase" size={24} color="#16a34a" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '600', color: '#166534' }}>
                  {pendingCount > 0
                    ? `${pendingCount} Entrega${pendingCount > 1 ? 's' : ''} Pendente${pendingCount > 1 ? 's' : ''}`
                    : 'Dia de Trabalho do Dono'
                  }
                </Text>
                <Text style={{ fontSize: 13, color: '#16a34a', marginTop: 4 }}>
                  {pendingCount > 0
                    ? 'Toca para registar entregas de hoje'
                    : 'Receita de hoje vai para o dono'
                  }
                </Text>
              </View>
              {pendingCount > 0 && (
                <FontAwesome name="clock-o" size={20} color="#16a34a" />
              )}
            </View>
          </Pressable>
        ) : null}

        {/* Debt Alert - Only if there are debts */}
        {driversWithDebt > 0 && (
          <Pressable
            onPress={() => router.push('/(stack)/dividas')}
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 12,
              padding: 16,
              marginBottom: 16,
              borderLeftWidth: 4,
              borderLeftColor: '#ef4444',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome name="exclamation-triangle" size={20} color="#dc2626" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#991b1b' }}>
                  {driversWithDebt} motorista{driversWithDebt > 1 ? 's' : ''} com dívida
                </Text>
                <Text style={{ fontSize: 12, color: '#b91c1c', marginTop: 2 }}>
                  Total: {formatMZN(totalDebt)}
                </Text>
              </View>
              <FontAwesome name="angle-right" size={16} color="#dc2626" />
            </View>
          </Pressable>
        )}

        {/* Stats rápidos */}
        <View style={{ flexDirection: 'row', marginBottom: 16, gap: 12 }}>
          <View style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
          }}>
            <Text style={{ fontSize: 24, fontWeight: '700', color: '#22c55e' }}>
              {totals.count}
            </Text>
            <Text style={{ fontSize: 12, color: '#6b7280' }}>Entregas hoje</Text>
          </View>
          <View style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 16,
            alignItems: 'center',
          }}>
            <Text style={{ fontSize: 24, fontWeight: '700', color: '#3b82f6' }}>
              {activeVehicles}
            </Text>
            <Text style={{ fontSize: 12, color: '#6b7280' }}>Viaturas activas</Text>
          </View>
          <Pressable
            onPress={() => router.push('/(stack)/calendario')}
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
            }}>
            <FontAwesome name="calendar" size={24} color="#8b5cf6" />
            <Text style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>Calendário</Text>
          </Pressable>
        </View>

        {/* Bloco 3 - Últimas Entregas */}
        <View style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
          elevation: 2,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#111827' }}>
              Entregas de hoje
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/entregas')}>
              <Text style={{ color: '#22c55e', fontSize: 14 }}>Ver todas →</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator size="small" color="#22c55e" />
          ) : completedDeliveries.length === 0 ? (
            <Text style={{ color: '#6b7280', textAlign: 'center', paddingVertical: 20 }}>
              Nenhuma entrega registada ainda
            </Text>
          ) : (
            completedDeliveries.slice(0, 5).map((contract, index) => (
              <View
                key={contract.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                  borderBottomWidth: index < Math.min(completedDeliveries.length, 5) - 1 ? 1 : 0,
                  borderBottomColor: '#f3f4f6',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#f3f4f6',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    <FontAwesome name="car" size={16} color="#6b7280" />
                  </View>
                  <View>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: '#111827' }}>
                      {contract.vehicle?.plate || 'N/A'}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#6b7280' }}>
                      {contract.driver?.name || 'N/A'}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{
                    fontSize: 14,
                    fontWeight: '500',
                    color: '#111827',
                    marginRight: 8,
                  }}>
                    {formatMZN(contract.delivery?.delivered_value || 0)}
                  </Text>
                  <StatusIcon status={contract.delivery?.status || 'full'} />
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView >
  );
}
