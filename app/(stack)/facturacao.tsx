import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    Pressable,
    StyleSheet,
    ActivityIndicator,
    Alert,
    Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSubscription, PLANS, Plan, ENTERPRISE_CONTACT } from '@/lib/subscription';
import { usePlanLimits } from '@/lib/usePlanLimits';
import ContactModal from '@/components/ContactModal';
import PaymentMethodModal from '@/components/PaymentMethodModal';

const { width: screenWidth } = Dimensions.get('window');

type BillingCycle = 'monthly' | 'quarterly' | 'yearly';

// Plan icons mapping
const PLAN_ICONS: Record<string, string> = {
    trial: 'gift',
    basico: 'car',
    profissional: 'briefcase',
    frota: 'truck',
    empresa: 'building',
};

// Plan gradient colors
const PLAN_GRADIENTS: Record<string, [string, string]> = {
    trial: ['#fef3c7', '#fde68a'],
    basico: ['#ecfdf5', '#d1fae5'],
    profissional: ['#eff6ff', '#dbeafe'],
    frota: ['#f5f3ff', '#ede9fe'],
    empresa: ['#fdf2f8', '#fce7f3'],
};

// ==========================================
// CYCLE TOGGLE COMPONENT
// ==========================================

interface CycleToggleProps {
    selectedCycle: BillingCycle;
    onSelectCycle: (cycle: BillingCycle) => void;
    quarterlyDiscount: number;
    yearlyDiscount: number;
}

function CycleToggle({ selectedCycle, onSelectCycle, quarterlyDiscount, yearlyDiscount }: CycleToggleProps) {
    return (
        <View style={styles.cycleToggleContainer}>
            <Pressable
                style={[styles.cycleOption, selectedCycle === 'monthly' && styles.cycleOptionActive]}
                onPress={() => onSelectCycle('monthly')}
            >
                <Text style={[styles.cycleOptionText, selectedCycle === 'monthly' && styles.cycleOptionTextActive]}>
                    Mensal
                </Text>
            </Pressable>

            <Pressable
                style={[styles.cycleOption, selectedCycle === 'quarterly' && styles.cycleOptionActive]}
                onPress={() => onSelectCycle('quarterly')}
            >
                <Text style={[styles.cycleOptionText, selectedCycle === 'quarterly' && styles.cycleOptionTextActive]}>
                    Trimestral
                </Text>
                {quarterlyDiscount > 0 && (
                    <View style={styles.cycleDiscount}>
                        <Text style={styles.cycleDiscountText}>-{quarterlyDiscount}%</Text>
                    </View>
                )}
            </Pressable>

            <Pressable
                style={[styles.cycleOption, selectedCycle === 'yearly' && styles.cycleOptionActive]}
                onPress={() => onSelectCycle('yearly')}
            >
                <Text style={[styles.cycleOptionText, selectedCycle === 'yearly' && styles.cycleOptionTextActive]}>
                    Anual
                </Text>
                {yearlyDiscount > 0 && (
                    <View style={[styles.cycleDiscount, styles.cycleDiscountBest]}>
                        <Text style={styles.cycleDiscountText}>-{yearlyDiscount}%</Text>
                    </View>
                )}
            </Pressable>
        </View>
    );
}

// ==========================================
// PLAN CARD COMPONENT - REDESIGNED
// ==========================================

interface PlanCardProps {
    plan: Plan;
    isCurrentPlan: boolean;
    selectedCycle: BillingCycle;
    onSelectCycle: (cycle: BillingCycle) => void;
    onSelect: () => void;
    onContactEnterprise: () => void;
}

function PlanCard({ plan, isCurrentPlan, selectedCycle, onSelectCycle, onSelect, onContactEnterprise }: PlanCardProps) {
    const price = plan.pricing[selectedCycle];
    const gradientColors = PLAN_GRADIENTS[plan.id] || ['#f9fafb', '#f3f4f6'];
    const iconName = PLAN_ICONS[plan.id] || 'star';

    // Calculate discount percentage
    const getDiscount = (cycle: BillingCycle): number => {
        if (cycle === 'monthly') return 0;
        const monthlyTotal = plan.pricing.monthly * (cycle === 'quarterly' ? 3 : 12);
        if (monthlyTotal === 0) return 0;
        return Math.round((1 - plan.pricing[cycle] / monthlyTotal) * 100);
    };

    const quarterlyDiscount = getDiscount('quarterly');
    const yearlyDiscount = getDiscount('yearly');

    return (
        <View style={[
            styles.planCard,
            isCurrentPlan && styles.planCardCurrent,
            plan.recommended && styles.planCardRecommended
        ]}>
            {/* Recommended Badge */}
            {plan.recommended && (
                <View style={styles.recommendedRibbon}>
                    <Text style={styles.recommendedRibbonText}>⭐ Mais Popular</Text>
                </View>
            )}

            {/* Current Plan Badge */}
            {isCurrentPlan && (
                <View style={styles.currentPlanRibbon}>
                    <Text style={styles.currentPlanRibbonText}>✓ Seu Plano</Text>
                </View>
            )}

            {/* Header with Icon */}
            <View style={[styles.planHeader, { backgroundColor: gradientColors[0] }]}>
                <View style={[styles.planIconContainer, { backgroundColor: gradientColors[1] }]}>
                    <FontAwesome name={iconName as any} size={24} color="#374151" />
                </View>
                <View style={styles.planTitleContainer}>
                    <Text style={styles.planName}>{plan.name}</Text>
                    <Text style={styles.planDescription} numberOfLines={2}>{plan.description}</Text>
                </View>
            </View>

            {/* Price Section */}
            <View style={styles.priceSection}>
                {plan.isEnterprise ? (
                    <View style={styles.enterprisePriceContainer}>
                        <Text style={styles.enterprisePriceLabel}>A partir de</Text>
                        <View style={styles.enterprisePriceRow}>
                            <Text style={styles.enterprisePrice}>350</Text>
                            <Text style={styles.enterprisePriceCurrency}> MZN/viatura</Text>
                        </View>
                    </View>
                ) : plan.pricing.monthly === 0 ? (
                    <View style={styles.freePriceContainer}>
                        <Text style={styles.freeBadge}>GRÁTIS</Text>
                        <Text style={styles.trialDuration}>7 dias de teste</Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.priceRow}>
                            <Text style={styles.priceCurrency}>MZN</Text>
                            <Text style={styles.priceValue}>{price.toLocaleString()}</Text>
                        </View>
                        <Text style={styles.pricePeriod}>
                            por {selectedCycle === 'monthly' ? 'mês' : selectedCycle === 'quarterly' ? 'trimestre' : 'ano'}
                        </Text>
                    </>
                )}
            </View>

            {/* Cycle Selector (only for paid plans) */}
            {plan.pricing.monthly > 0 && !plan.isEnterprise && (
                <CycleToggle
                    selectedCycle={selectedCycle}
                    onSelectCycle={onSelectCycle}
                    quarterlyDiscount={quarterlyDiscount}
                    yearlyDiscount={yearlyDiscount}
                />
            )}

            {/* Limits Grid */}
            <View style={styles.limitsGrid}>
                <View style={styles.limitBox}>
                    <FontAwesome name="car" size={18} color="#22c55e" />
                    <Text style={styles.limitValue}>
                        {plan.limits.vehicles === -1 ? '∞' : plan.limits.vehicles}
                    </Text>
                    <Text style={styles.limitLabel}>Viaturas</Text>
                </View>
                <View style={styles.limitBox}>
                    <FontAwesome name="user" size={18} color="#3b82f6" />
                    <Text style={styles.limitValue}>
                        {plan.limits.drivers === -1 ? '∞' : plan.limits.drivers}
                    </Text>
                    <Text style={styles.limitLabel}>Motoristas</Text>
                </View>
                <View style={styles.limitBox}>
                    <FontAwesome name="users" size={18} color="#8b5cf6" />
                    <Text style={styles.limitValue}>
                        {plan.limits.users === -1 ? '∞' : plan.limits.users}
                    </Text>
                    <Text style={styles.limitLabel}>Utilizadores</Text>
                </View>
            </View>

            {/* Features List */}
            <View style={styles.featuresList}>
                {plan.features.map((feature, index) => (
                    <View key={index} style={styles.featureRow}>
                        <View style={styles.featureCheck}>
                            <FontAwesome name="check" size={10} color="#fff" />
                        </View>
                        <Text style={styles.featureText}>{feature}</Text>
                    </View>
                ))}
            </View>

            {/* Action Button */}
            {plan.isEnterprise ? (
                <Pressable
                    style={({ pressed }) => [styles.enterpriseButton, pressed && styles.buttonPressed]}
                    onPress={onContactEnterprise}
                >
                    <FontAwesome name="whatsapp" size={18} color="#fff" />
                    <Text style={styles.buttonText}>Fale Connosco</Text>
                </Pressable>
            ) : isCurrentPlan ? (
                <View style={styles.currentButton}>
                    <FontAwesome name="check-circle" size={18} color="#22c55e" />
                    <Text style={styles.currentButtonText}>Plano Actual</Text>
                </View>
            ) : (
                <Pressable
                    style={({ pressed }) => [styles.selectButton, pressed && styles.buttonPressed]}
                    onPress={onSelect}
                >
                    <Text style={styles.buttonText}>Selecionar Plano</Text>
                    <FontAwesome name="arrow-right" size={14} color="#fff" />
                </Pressable>
            )}
        </View>
    );
}

// ==========================================
// USAGE CARD - REDESIGNED
// ==========================================

function UsageCard() {
    const { usage, loading } = usePlanLimits();
    const { getCurrentPlan, getTrialDaysRemaining, isTrialActive } = useSubscription();
    const plan = getCurrentPlan();
    const trialDays = getTrialDaysRemaining();

    if (loading || !usage) {
        return (
            <View style={styles.usageCard}>
                <ActivityIndicator color="#22c55e" size="large" />
            </View>
        );
    }

    const getProgressColor = (percentage: number): string => {
        if (percentage >= 90) return '#ef4444';
        if (percentage >= 70) return '#f59e0b';
        return '#22c55e';
    };

    const renderUsageBar = (label: string, icon: string, current: number, limit: number, percentage: number, color: string) => (
        <View style={styles.usageBarContainer}>
            <View style={styles.usageBarHeader}>
                <View style={styles.usageBarLabel}>
                    <FontAwesome name={icon as any} size={14} color={color} />
                    <Text style={styles.usageBarLabelText}>{label}</Text>
                </View>
                <Text style={styles.usageBarValue}>
                    <Text style={{ fontWeight: '700', color }}>{current}</Text>
                    <Text style={{ color: '#9ca3af' }}> / {limit === -1 ? '∞' : limit}</Text>
                </Text>
            </View>
            <View style={styles.usageBarTrack}>
                <View
                    style={[
                        styles.usageBarFill,
                        {
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: getProgressColor(percentage)
                        }
                    ]}
                />
            </View>
        </View>
    );

    return (
        <View style={styles.usageCard}>
            {/* Plan Name and Trial Status */}
            <View style={styles.usageCardHeader}>
                <View>
                    <Text style={styles.usageCardTitle}>Plano {plan.name}</Text>
                    {isTrialActive() && (
                        <View style={styles.trialBadge}>
                            <FontAwesome name="clock-o" size={12} color="#f59e0b" />
                            <Text style={styles.trialBadgeText}>{trialDays} dias restantes</Text>
                        </View>
                    )}
                </View>
                <View style={[styles.planIconSmall, { backgroundColor: PLAN_GRADIENTS[plan.id]?.[0] || '#f3f4f6' }]}>
                    <FontAwesome name={PLAN_ICONS[plan.id] as any || 'star'} size={16} color="#374151" />
                </View>
            </View>

            {/* Usage Bars */}
            <View style={styles.usageBarsContainer}>
                {renderUsageBar('Viaturas', 'car', usage.vehicles.current, usage.vehicles.limit, usage.vehicles.percentage, '#22c55e')}
                {renderUsageBar('Motoristas', 'user', usage.drivers.current, usage.drivers.limit, usage.drivers.percentage, '#3b82f6')}
                {renderUsageBar('Utilizadores', 'users', usage.users.current, usage.users.limit, usage.users.percentage, '#8b5cf6')}
            </View>
        </View>
    );
}

// ==========================================
// MAIN SCREEN
// ==========================================

export default function FacturacaoScreen() {
    const {
        subscription,
        loading,
        getCurrentPlan,
        initiatePayment,
        paymentLoading,
        pendingPayment,
        PAYMENT_METHODS: paymentMethods
    } = useSubscription();
    const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('monthly');
    const [showContactModal, setShowContactModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<Plan | null>(null);

    const currentPlan = getCurrentPlan();

    const handleSelectPlan = (planId: string) => {
        const plan = PLANS.find(p => p.id === planId);
        if (!plan) return;

        setSelectedPlanForPayment(plan);
        setShowPaymentModal(true);
    };

    const handlePaymentMethodSelect = async (method: 'mpesa' | 'emola') => {
        if (!selectedPlanForPayment) return;

        const result = await initiatePayment(selectedPlanForPayment.id, selectedCycle, method);

        if (!result.success) {
            setShowPaymentModal(false);
            Alert.alert('Erro', result.error || 'Erro ao iniciar pagamento');
        } else {
            setShowPaymentModal(false);
            Alert.alert(
                '✅ Pagamento Iniciado',
                'Complete o pagamento no browser. Após pagar, a sua subscrição será activada automaticamente.',
                [{ text: 'OK' }]
            );
        }
    };

    const getCycleName = () => {
        return selectedCycle === 'monthly' ? 'Mensal' : selectedCycle === 'quarterly' ? 'Trimestral' : 'Anual';
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Stack.Screen options={{ title: 'Facturação', headerShown: true }} />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#22c55e" />
                    <Text style={styles.loadingText}>A carregar...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['bottom']}>
            <Stack.Screen options={{ title: 'Facturação', headerShown: true }} />

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Current Usage */}
                <UsageCard />

                {/* Section Header */}
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>Escolha o seu plano</Text>
                    <Text style={styles.sectionSubtitle}>Upgrade para desbloquear mais funcionalidades</Text>
                </View>

                {/* Plans */}
                {PLANS.map(plan => (
                    <PlanCard
                        key={plan.id}
                        plan={plan}
                        isCurrentPlan={currentPlan.id === plan.id}
                        selectedCycle={selectedCycle}
                        onSelectCycle={setSelectedCycle}
                        onSelect={() => handleSelectPlan(plan.id)}
                        onContactEnterprise={() => setShowContactModal(true)}
                    />
                ))}

                {/* B2B Footer */}
                <View style={styles.b2bFooter}>
                    <FontAwesome name="building-o" size={20} color="#6b7280" />
                    <Text style={styles.b2bFooterText}>{ENTERPRISE_CONTACT.message}</Text>
                </View>
            </ScrollView>

            {/* Contact Modal */}
            <ContactModal
                visible={showContactModal}
                onClose={() => setShowContactModal(false)}
            />

            {/* Payment Method Modal */}
            <PaymentMethodModal
                visible={showPaymentModal}
                onClose={() => setShowPaymentModal(false)}
                planName={selectedPlanForPayment?.name || ''}
                amount={selectedPlanForPayment?.pricing[selectedCycle] || 0}
                cycleName={getCycleName()}
                onSelectMethod={handlePaymentMethodSelect}
                loading={paymentLoading}
            />
        </SafeAreaView>
    );
}

// ==========================================
// STYLES - PREMIUM DESIGN
// ==========================================

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 16,
        color: '#6b7280',
    },
    scrollContent: {
        padding: 16,
        paddingBottom: 40,
    },

    // Usage Card
    usageCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    usageCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    usageCardTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#111827',
    },
    trialBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#fef3c7',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        marginTop: 6,
    },
    trialBadgeText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#92400e',
    },
    planIconSmall: {
        width: 40,
        height: 40,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
    },
    usageBarsContainer: {
        gap: 16,
    },
    usageBarContainer: {
        gap: 8,
    },
    usageBarHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    usageBarLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    usageBarLabelText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#374151',
    },
    usageBarValue: {
        fontSize: 14,
    },
    usageBarTrack: {
        height: 8,
        backgroundColor: '#e5e7eb',
        borderRadius: 4,
        overflow: 'hidden',
    },
    usageBarFill: {
        height: '100%',
        borderRadius: 4,
    },

    // Section Header
    sectionHeader: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 15,
        color: '#6b7280',
    },

    // Plan Card
    planCard: {
        backgroundColor: '#fff',
        borderRadius: 24,
        marginBottom: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 4,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    planCardCurrent: {
        borderColor: '#22c55e',
    },
    planCardRecommended: {
        borderColor: '#3b82f6',
    },
    recommendedRibbon: {
        position: 'absolute',
        top: 12,
        right: -28,
        backgroundColor: '#3b82f6',
        paddingHorizontal: 30,
        paddingVertical: 6,
        transform: [{ rotate: '45deg' }],
        zIndex: 10,
    },
    recommendedRibbonText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
    },
    currentPlanRibbon: {
        position: 'absolute',
        top: 12,
        left: 12,
        backgroundColor: '#22c55e',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        zIndex: 10,
    },
    currentPlanRibbonText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '700',
    },
    planHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        gap: 16,
    },
    planIconContainer: {
        width: 56,
        height: 56,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    planTitleContainer: {
        flex: 1,
    },
    planName: {
        fontSize: 22,
        fontWeight: '800',
        color: '#111827',
    },
    planDescription: {
        fontSize: 13,
        color: '#6b7280',
        marginTop: 2,
    },

    // Price Section
    priceSection: {
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    priceCurrency: {
        fontSize: 16,
        fontWeight: '600',
        color: '#6b7280',
        marginTop: 4,
        marginRight: 4,
    },
    priceValue: {
        fontSize: 40,
        fontWeight: '800',
        color: '#111827',
        lineHeight: 44,
    },
    pricePeriod: {
        fontSize: 14,
        color: '#9ca3af',
        marginTop: 2,
    },
    freePriceContainer: {
        alignItems: 'flex-start',
    },
    freeBadge: {
        fontSize: 32,
        fontWeight: '800',
        color: '#22c55e',
    },
    trialDuration: {
        fontSize: 14,
        color: '#22c55e',
        fontWeight: '500',
        marginTop: 2,
    },
    enterprisePriceContainer: {},
    enterprisePriceLabel: {
        fontSize: 12,
        color: '#9ca3af',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    enterprisePriceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    enterprisePrice: {
        fontSize: 32,
        fontWeight: '800',
        color: '#111827',
    },
    enterprisePriceCurrency: {
        fontSize: 14,
        color: '#6b7280',
    },

    // Cycle Toggle
    cycleToggleContainer: {
        flexDirection: 'row',
        marginHorizontal: 20,
        marginBottom: 16,
        backgroundColor: '#f1f5f9',
        borderRadius: 14,
        padding: 4,
    },
    cycleOption: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 10,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 6,
    },
    cycleOptionActive: {
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    cycleOptionText: {
        fontSize: 13,
        fontWeight: '500',
        color: '#64748b',
    },
    cycleOptionTextActive: {
        color: '#111827',
        fontWeight: '700',
    },
    cycleDiscount: {
        backgroundColor: '#dcfce7',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    cycleDiscountBest: {
        backgroundColor: '#fef08a',
    },
    cycleDiscountText: {
        fontSize: 10,
        fontWeight: '700',
        color: '#15803d',
    },

    // Limits Grid
    limitsGrid: {
        flexDirection: 'row',
        marginHorizontal: 20,
        marginBottom: 16,
        gap: 12,
    },
    limitBox: {
        flex: 1,
        backgroundColor: '#f8fafc',
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
        gap: 4,
    },
    limitValue: {
        fontSize: 20,
        fontWeight: '800',
        color: '#111827',
    },
    limitLabel: {
        fontSize: 11,
        color: '#6b7280',
    },

    // Features List
    featuresList: {
        paddingHorizontal: 20,
        paddingBottom: 16,
    },
    featureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 10,
    },
    featureCheck: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#22c55e',
        justifyContent: 'center',
        alignItems: 'center',
    },
    featureText: {
        fontSize: 14,
        color: '#374151',
        flex: 1,
    },

    // Buttons
    selectButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#22c55e',
        marginHorizontal: 20,
        marginBottom: 20,
        paddingVertical: 16,
        borderRadius: 14,
    },
    buttonPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.98 }],
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    currentButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#f0fdf4',
        marginHorizontal: 20,
        marginBottom: 20,
        paddingVertical: 16,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: '#22c55e',
    },
    currentButtonText: {
        color: '#22c55e',
        fontSize: 16,
        fontWeight: '700',
    },
    enterpriseButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#25D366',
        marginHorizontal: 20,
        marginBottom: 20,
        paddingVertical: 16,
        borderRadius: 14,
    },

    // B2B Footer
    b2bFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingVertical: 24,
        marginTop: 8,
    },
    b2bFooterText: {
        fontSize: 14,
        color: '#6b7280',
    },
});
